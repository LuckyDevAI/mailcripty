#!/usr/bin/env bash
# Installa il nodo MX di MailCripty su un server Debian/Ubuntu appena creato.
# Uso (come root, dentro questa cartella):  ./setup.sh
set -euo pipefail

cd "$(dirname "$0")"
[ "$(id -u)" -eq 0 ] || { echo "Esegui lo script come root." >&2; exit 1; }
[ -f .env ] || { echo "Manca il file .env: copia .env.example in .env e compilalo." >&2; exit 1; }

set -a; . ./.env; set +a
: "${MX_HOSTNAME:?MX_HOSTNAME mancante in .env}"
: "${INBOUND_EMAIL_SECRET:?INBOUND_EMAIL_SECRET mancante in .env}"
chmod 600 .env

echo "==> Pacchetti di base"
export DEBIAN_FRONTEND=noninteractive
apt-get update -y
apt-get install -y ca-certificates curl certbot dnsutils ufw unattended-upgrades
command -v docker >/dev/null || curl -fsSL https://get.docker.com | sh

echo "==> Controllo DNS di ${MX_HOSTNAME}"
PUBLIC_IP="$(curl -fsS4 https://api.ipify.org || true)"
DNS_IP="$(dig +short A "${MX_HOSTNAME}" | tail -n1)"
if [ -z "${DNS_IP}" ] || [ "${DNS_IP}" != "${PUBLIC_IP}" ]; then
  echo "Il record A di ${MX_HOSTNAME} (${DNS_IP:-assente}) non punta a questo server (${PUBLIC_IP:-sconosciuto})." >&2
  echo "Crea il record A (senza proxy) e rilancia lo script." >&2
  exit 1
fi
PTR="$(dig +short -x "${PUBLIC_IP}" | sed 's/\.$//' | tail -n1)"
[ "${PTR}" = "${MX_HOSTNAME}" ] || echo "ATTENZIONE: il reverse DNS è '${PTR:-assente}', dovrebbe essere '${MX_HOSTNAME}'. Impostalo nel pannello del provider."

echo "==> Firewall: SSH, 25 (posta), 80 (rinnovo certificato)"
ufw allow OpenSSH >/dev/null
ufw allow 25/tcp >/dev/null
ufw allow 80/tcp >/dev/null
ufw --force enable >/dev/null

echo "==> Certificato TLS"
mkdir -p certs
HOOK="$(pwd)/renew-hook.sh"
cat > "${HOOK}" <<HOOKEOF
#!/usr/bin/env bash
set -euo pipefail
install -o 1000 -g 1000 -m 600 /etc/letsencrypt/live/${MX_HOSTNAME}/privkey.pem "$(pwd)/certs/privkey.pem"
install -o 1000 -g 1000 -m 644 /etc/letsencrypt/live/${MX_HOSTNAME}/fullchain.pem "$(pwd)/certs/fullchain.pem"
docker kill -s HUP mailcripty-mx >/dev/null 2>&1 || true
HOOKEOF
chmod 700 "${HOOK}"
certbot certonly --standalone --non-interactive --agree-tos --register-unsafely-without-email \
  --keep-until-expiring -d "${MX_HOSTNAME}" --deploy-hook "${HOOK}"
"${HOOK}"

echo "==> Avvio del gateway"
docker compose up -d --build
sleep 3
docker compose ps
echo
echo "Fatto. Log in tempo reale:  docker compose logs -f gateway"

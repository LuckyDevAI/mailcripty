#!/usr/bin/env bash
# Abilita mailcripty.eu sul gateway MX. Non modifica alcun record DNS.
# Uso, dalla cartella mx-gateway:  sudo bash abilita-eu.sh
set -euo pipefail

DOMINIO="mailcripty.eu"

[ -f .env ] || { echo "ERRORE: .env non trovato. Esegui lo script dalla cartella mx-gateway."; exit 1; }

BACKUP=".env.bak-$(date +%Y%m%d-%H%M%S)"
cp -p .env "$BACKUP"
echo "Copia di sicurezza: $BACKUP"

# Aggiunge il dominio senza cancellare quelli eventualmente già presenti.
ATTUALI="$(sed -n 's/^ACCEPT_DOMAINS=//p' .env | tail -n 1 | tr -d ' \r"')"
case ",$ATTUALI," in
  *",$DOMINIO,"*) NUOVI="$ATTUALI" ;;
  ",,")           NUOVI="$DOMINIO" ;;
  *)              NUOVI="$ATTUALI,$DOMINIO" ;;
esac

if grep -q '^ACCEPT_DOMAINS=' .env; then
  sed -i "s|^ACCEPT_DOMAINS=.*|ACCEPT_DOMAINS=$NUOVI|" .env
else
  printf '\nACCEPT_DOMAINS=%s\n' "$NUOVI" >> .env
fi
grep -E '^(ACCEPT|REWRITE)_DOMAINS=' .env

docker compose up -d

echo "Verifica (nessuna email viene inviata)..."
python3 - <<'PY'
import smtplib, sys, time

CASI = [("prova@mailcripty.eu", 250),
        ("prova@mxtest.mailcripty.com", 250),
        ("prova@gmail.com", 550)]

for tentativo in range(6):
    time.sleep(5)
    try:
        with smtplib.SMTP("mx1.mailcripty.com", 25, timeout=15) as s:
            s.ehlo()
            esiti = []
            for indirizzo, atteso in CASI:
                s.rset()
                s.mail("")
                esiti.append((indirizzo, s.rcpt(indirizzo)[0], atteso))
        break
    except (OSError, smtplib.SMTPException) as errore:
        print("Gateway non ancora raggiungibile:", errore)
else:
    sys.exit("VERIFICA NON ESEGUITA: controlla con 'docker compose logs gateway'.")

for indirizzo, codice, atteso in esiti:
    print("OK " if codice == atteso else "NO ", indirizzo, codice, "atteso", atteso)
sys.exit(0 if all(c == a for _, c, a in esiti) else "VERIFICA FALLITA")
PY

echo "Fatto. Per tornare indietro: cp $BACKUP .env && docker compose up -d"

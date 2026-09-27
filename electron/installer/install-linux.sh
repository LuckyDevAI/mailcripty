#!/usr/bin/env bash
# Installazione MailCripty per Linux.
# Chiede (premi INVIO per il valore predefinito: Si):
#   1. voce nel menu delle applicazioni
#   2. icona sul Desktop
#   3. avvio automatico al login
set -e

SRC="$(cd "$(dirname "$0")" && pwd)"
DEST="$HOME/.local/share/MailCripty"
APP_BIN="$DEST/MailCripty"
ICON="$DEST/resources/app/build/icon.png"

echo
echo "=========================================="
echo "  MailCripty - Installazione (Linux)"
echo "=========================================="
echo
echo "Cartella di installazione:"
echo "  $DEST"
echo

ask() {
  # $1 = domanda, risposta predefinita S
  local ans
  read -r -p "$1 [S/n]: " ans
  case "$ans" in
    n|N|no|NO|No) return 1 ;;
    *) return 0 ;;
  esac
}

OPT_MENU=1; OPT_DESKTOP=1; OPT_AUTOSTART=1
ask "Aggiungere al menu delle applicazioni?" || OPT_MENU=0
ask "Aggiungere l'icona sul Desktop?" || OPT_DESKTOP=0
ask "Avviare MailCripty automaticamente al login?" || OPT_AUTOSTART=0

echo
read -r -p "Premi INVIO per procedere..."

if [ -d "$DEST" ]; then
  echo "Rimozione versione precedente..."
  rm -rf "$DEST"
fi

echo "Copia dei file in corso..."
mkdir -p "$DEST"
cp -a "$SRC"/. "$DEST"/
chmod +x "$APP_BIN" 2>/dev/null || true

ICON_LINE="Icon=mailcripty"
[ -f "$ICON" ] && ICON_LINE="Icon=$ICON"

write_desktop_file() {
  # $1 = percorso del file .desktop
  cat > "$1" <<EOF
[Desktop Entry]
Type=Application
Name=MailCripty
Comment=Email cifrata end-to-end
Exec=$APP_BIN
$ICON_LINE
Terminal=false
Categories=Network;Email;
StartupNotify=true
EOF
  chmod +x "$1"
}

if [ "$OPT_MENU" -eq 1 ]; then
  echo "Creazione voce nel menu delle applicazioni..."
  mkdir -p "$HOME/.local/share/applications"
  write_desktop_file "$HOME/.local/share/applications/mailcripty.desktop"
  command -v update-desktop-database >/dev/null 2>&1 && \
    update-desktop-database "$HOME/.local/share/applications" 2>/dev/null || true
else
  rm -f "$HOME/.local/share/applications/mailcripty.desktop"
fi

if [ "$OPT_DESKTOP" -eq 1 ]; then
  echo "Creazione icona sul Desktop..."
  DESKTOP_DIR="$(xdg-user-dir DESKTOP 2>/dev/null || echo "$HOME/Desktop")"
  mkdir -p "$DESKTOP_DIR"
  write_desktop_file "$DESKTOP_DIR/MailCripty.desktop"
  command -v gio >/dev/null 2>&1 && \
    gio set "$DESKTOP_DIR/MailCripty.desktop" metadata::trusted true 2>/dev/null || true
else
  DESKTOP_DIR="$(xdg-user-dir DESKTOP 2>/dev/null || echo "$HOME/Desktop")"
  rm -f "$DESKTOP_DIR/MailCripty.desktop"
fi

if [ "$OPT_AUTOSTART" -eq 1 ]; then
  echo "Attivazione avvio automatico al login..."
  mkdir -p "$HOME/.config/autostart"
  write_desktop_file "$HOME/.config/autostart/mailcripty.desktop"
else
  rm -f "$HOME/.config/autostart/mailcripty.desktop"
fi

echo
echo "=========================================="
echo "  Installazione completata!"
echo "  Menu: $([ $OPT_MENU -eq 1 ] && echo Si || echo No) | Desktop: $([ $OPT_DESKTOP -eq 1 ] && echo Si || echo No) | Avvio automatico: $([ $OPT_AUTOSTART -eq 1 ] && echo Si || echo No)"
echo "=========================================="
echo
read -r -p "Avviare MailCripty adesso? [S/n]: " ans
case "$ans" in
  n|N|no|NO|No) ;;
  *) nohup "$APP_BIN" >/dev/null 2>&1 & ;;
esac

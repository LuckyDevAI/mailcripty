#!/bin/bash
# Installazione MailCripty per macOS.
# Doppio clic su questo file dopo aver estratto lo zip.
# Chiede (premi INVIO per il valore predefinito: Si):
#   1. voce nel menu Applicazioni (cartella /Applications)
#   2. icona sul Desktop
#   3. avvio automatico al login
set -e

SRC="$(cd "$(dirname "$0")" && pwd)"
APP_SRC="$SRC/MailCripty.app"
[ -d "$APP_SRC" ] || APP_SRC="$(find "$SRC" -maxdepth 2 -name 'MailCripty.app' | head -1)"
DEST="/Applications/MailCripty.app"

echo
echo "=========================================="
echo "  MailCripty - Installazione (macOS)"
echo "=========================================="
echo

if [ ! -d "$APP_SRC" ]; then
  echo "ERRORE: MailCripty.app non trovata accanto a questo script."
  read -r -p "Premi INVIO per chiudere..."
  exit 1
fi

ask() {
  local ans
  read -r -p "$1 [S/n]: " ans
  case "$ans" in
    n|N|no|NO|No) return 1 ;;
    *) return 0 ;;
  esac
}

OPT_MENU=1; OPT_DESKTOP=1; OPT_AUTOSTART=1
ask "Aggiungere alla cartella Applicazioni (Launchpad)?" || OPT_MENU=0
ask "Aggiungere l'icona sul Desktop?" || OPT_DESKTOP=0
ask "Avviare MailCripty automaticamente al login?" || OPT_AUTOSTART=0

echo
read -r -p "Premi INVIO per procedere..."

TARGET="$APP_SRC"
if [ "$OPT_MENU" -eq 1 ]; then
  echo "Copia in /Applications..."
  if [ -d "$DEST" ]; then rm -rf "$DEST"; fi
  if cp -a "$APP_SRC" "$DEST" 2>/dev/null; then
    TARGET="$DEST"
    xattr -dr com.apple.quarantine "$DEST" 2>/dev/null || true
  else
    echo "Permessi insufficienti per /Applications: l'app resta nella cartella corrente."
  fi
fi

if [ "$OPT_DESKTOP" -eq 1 ]; then
  echo "Creazione alias sul Desktop..."
  osascript -e "tell application \"Finder\" to make alias file to POSIX file \"$TARGET\" at POSIX file \"$HOME/Desktop\"" >/dev/null 2>&1 || \
    ln -sf "$TARGET" "$HOME/Desktop/MailCripty.app"
else
  rm -f "$HOME/Desktop/MailCripty" "$HOME/Desktop/MailCripty.app" 2>/dev/null || true
fi

if [ "$OPT_AUTOSTART" -eq 1 ]; then
  echo "Attivazione avvio automatico al login..."
  osascript -e "tell application \"System Events\" to make login item at end with properties {path:\"$TARGET\", hidden:false}" >/dev/null 2>&1 || \
    echo "Nota: aggiungi MailCripty da Impostazioni di Sistema > Generali > Elementi login."
else
  osascript -e "tell application \"System Events\" to delete login item \"MailCripty\"" >/dev/null 2>&1 || true
fi

echo
echo "=========================================="
echo "  Installazione completata!"
echo "  Applicazioni: $([ $OPT_MENU -eq 1 ] && echo Si || echo No) | Desktop: $([ $OPT_DESKTOP -eq 1 ] && echo Si || echo No) | Avvio automatico: $([ $OPT_AUTOSTART -eq 1 ] && echo Si || echo No)"
echo "=========================================="
echo
read -r -p "Avviare MailCripty adesso? [S/n]: " ans
case "$ans" in
  n|N|no|NO|No) ;;
  *) open "$TARGET" ;;
esac

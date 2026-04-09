#!/bin/bash
#
# Deploy-Script für den Familienplaner
# Baut die App und deployed sie per SSH auf einen Server.
#
# Verwendung:
#   ./deploy.sh                          # Nutzt Standardwerte
#   ./deploy.sh user@server /var/www/app # Eigene Werte
#
# Voraussetzungen:
#   - Node.js & npm installiert
#   - SSH-Zugang zum Server (am besten mit SSH-Key)
#   - rsync installiert (lokal & auf dem Server)

set -euo pipefail

# === Konfiguration ===
SERVER="${1:-user@dein-server.de}"
REMOTE_PATH="${2:-/var/www/familienplaner}"
BUILD_DIR="dist"

# Farben
GREEN='\033[0;32m'
RED='\033[0;31m'
NC='\033[0m'

log() { echo -e "${GREEN}[✓]${NC} $1"; }
err() { echo -e "${RED}[✗]${NC} $1"; exit 1; }

# === 1. Abhängigkeiten installieren ===
log "Installiere Abhängigkeiten..."
npm install --silent || err "npm install fehlgeschlagen"

# === 2. App bauen ===
log "Baue die App..."
npm run build || err "Build fehlgeschlagen"

[ -d "$BUILD_DIR" ] || err "Build-Verzeichnis '$BUILD_DIR' nicht gefunden"

# === 3. Auf Server deployen ===
log "Deploye nach ${SERVER}:${REMOTE_PATH} ..."
ssh "$SERVER" "mkdir -p $REMOTE_PATH"
rsync -avz --delete "$BUILD_DIR/" "$SERVER:$REMOTE_PATH/" || err "rsync fehlgeschlagen"

# === 4. Nginx neu laden (optional) ===
log "Lade Nginx neu..."
ssh "$SERVER" "sudo systemctl reload nginx 2>/dev/null || true"

log "Deployment abgeschlossen! 🎉"
echo ""
echo "Deine App ist jetzt live unter der Server-Adresse."

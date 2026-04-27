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

#!/bin/bash
#
# Deploy-Script für den Familienplaner
# Baut ein Docker-Image lokal und deployed es per SSH auf einen Server.
#
# Verwendung:
#   ./deploy.sh                          # Nutzt Standardwerte
#   ./deploy.sh user@server              # Eigener SSH-Host
#
# Voraussetzungen:
#   - Docker installiert (lokal & auf dem Server)
#   - SSH-Zugang zum Server (am besten mit SSH-Key)
#   - docker compose auf dem Server verfügbar

set -euo pipefail

# === Konfiguration ===
SERVER="${1:-user@dein-server.de}"
IMAGE_NAME="daily-nest-plans"
IMAGE_TAG="latest"

# Farben
GREEN='\033[0;32m'
RED='\033[0;31m'
NC='\033[0m'

log() { echo -e "${GREEN}[✓]${NC} $1"; }
err() { echo -e "${RED}[✗]${NC} $1"; exit 1; }

# === 1. Docker-Image lokal bauen ===
log "Baue Docker-Image ${IMAGE_NAME}:${IMAGE_TAG}..."
docker build -t "${IMAGE_NAME}:${IMAGE_TAG}" . || err "Docker-Build fehlgeschlagen"

# === 2. Image exportieren und auf Server laden ===
log "Übertrage Image auf ${SERVER}..."
docker save "${IMAGE_NAME}:${IMAGE_TAG}" | ssh "$SERVER" "docker load" || err "Image-Transfer fehlgeschlagen"

# === 3. compose.yaml auf Server kopieren ===
log "Kopiere compose.yaml auf den Server..."
ssh "$SERVER" "mkdir -p ~/${IMAGE_NAME}"
scp compose.yaml "$SERVER":~/"${IMAGE_NAME}/" || err "compose.yaml-Transfer fehlgeschlagen"

# === 4. Container auf dem Server neustarten ===
log "Starte Container auf dem Server neu..."
ssh "$SERVER" "cd ~/${IMAGE_NAME} && docker compose up -d --pull never" || err "docker compose up fehlgeschlagen"

log "Deployment abgeschlossen! 🎉"
echo ""
echo "Deine App läuft jetzt als Docker-Container auf ${SERVER}."

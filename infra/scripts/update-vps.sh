#!/usr/bin/env bash
# ==============================================================================
# Matjary (متجري) — Zero-Downtime VPS Rolling Update Script
# ==============================================================================

set -euo pipefail

BOLD='\033[1m'
GREEN='\033[0;32m'
CYAN='\033[0;36m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

echo -e "${CYAN}${BOLD}[Matjary Update] Starting rolling stack update...${NC}"

APP_DIR="/opt/matjary"
cd "$APP_DIR"

# 1. Fetch latest commits
echo -e "${YELLOW}Pulling latest changes from GitHub (main branch)...${NC}"
git fetch origin main
git reset --hard origin/main

# 2. Rebuild and restart modified containers
echo -e "${YELLOW}Rebuilding and restarting updated containers...${NC}"
docker compose -f docker-compose.prod.yml up -d --build --remove-orphans

# 3. Clean up dangling images
echo -e "${YELLOW}Pruning old dangling Docker images...${NC}"
docker image prune -f

# 4. Status check
echo ""
echo -e "${GREEN}${BOLD}Update complete! Current container status:${NC}"
docker compose -f docker-compose.prod.yml ps
echo ""


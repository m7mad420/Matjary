#!/usr/bin/env bash
# ==============================================================================
# Matjary (متجري) — Let's Encrypt SSL Provisioning with Certbot
# Run this after pointing your domain DNS records to your VPS IP.
# ==============================================================================

set -euo pipefail

BOLD='\033[1m'
GREEN='\033[0;32m'
CYAN='\033[0;36m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

if [ "$#" -lt 2 ]; then
  echo -e "${RED}[ERROR] Usage: bash $0 <domain> <admin_email>${NC}"
  echo -e "Example: bash $0 matjary.com admin@matjary.com"
  exit 1
fi

DOMAIN="$1"
EMAIL="$2"

echo -e "${CYAN}${BOLD}[SSL Setup] Requesting Let's Encrypt certificates for ${DOMAIN}...${NC}"

# Install certbot if not present
if ! command -v certbot &> /dev/null; then
  apt-get update -qq
  apt-get install -y -qq certbot
fi

# Request certificate
certbot certonly --standalone \
  -d "$DOMAIN" \
  -d "*.$DOMAIN" \
  --agree-tos \
  --email "$EMAIL" \
  --non-interactive \
  || echo -e "${YELLOW}Wildcard certificates require DNS-01 challenge. To use HTTP-01 challenge, specify exact subdomains.${NC}"

echo -e "${GREEN}SSL provisioning process finished. If using Cloudflare, enable 'Full (Strict)' mode in the Cloudflare SSL/TLS dashboard.${NC}"


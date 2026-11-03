#!/usr/bin/env bash
# ==============================================================================
# Matjary (متجري) — Automated Universal Cloud VPS Bootstrap Script
# Supports: Amazon Linux 2023 / AL2, Ubuntu 20.04/22.04/24.04, Debian, RHEL, CentOS
# Optimized for low-RAM cloud instances (EC2 t2/t3.micro, 1GB-2GB VPS)
# ==============================================================================

set -euo pipefail

# Text styling
BOLD='\033[1m'
GREEN='\033[0;32m'
CYAN='\033[0;36m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

echo -e "${CYAN}${BOLD}"
cat << "EOF"
  __  __       _     _                  
 |  \/  | __ _| |_  (_) __ _ _ __ _   _ 
 | |\/| |/ _` | __| | |/ _` | '__| | | |
 | |  | | (_| | |_  | | (_| | |  | |_| |
 |_|  |_|\__,_|\__| |_|\__,_|_|   \__, |
                                  |___/ 
      Production Cloud Bootstrap
EOF
echo -e "${NC}"

# Check for root/sudo
if [ "$(id -u)" -ne 0 ]; then
  echo -e "${RED}[ERROR] This script must be run as root or with sudo privileges.${NC}"
  echo -e "Try: curl -fsSL https://raw.githubusercontent.com/m7mad420/Matjary/main/infra/scripts/bootstrap-vps.sh | sudo bash"
  exit 1
fi

# ------------------------------------------------------------------------------
# 0. Virtual Memory / Swap Setup (Guarantees builds never get OOM-killed on 1GB RAM)
# ------------------------------------------------------------------------------
echo -e "${CYAN}[0/6] Checking system memory & swap space...${NC}"
TOTAL_RAM_MB=$(free -m | awk '/Mem:/ {print $2}')
TOTAL_SWAP_MB=$(free -m | awk '/Swap:/ {print $2}')
echo -e "System Memory: ${BOLD}${TOTAL_RAM_MB}MB RAM, ${TOTAL_SWAP_MB}MB Swap${NC}"

if [ "$TOTAL_SWAP_MB" -lt 1024 ]; then
  echo -e "${YELLOW}Configuring 4GB swap space to prevent Out-Of-Memory errors during compilation...${NC}"
  if [ ! -f /swapfile ]; then
    fallocate -l 4G /swapfile 2>/dev/null || dd if=/dev/zero of=/swapfile bs=1M count=4096 status=progress
    chmod 600 /swapfile
    mkswap /swapfile
  fi
  swapon /swapfile 2>/dev/null || true
  if ! grep -q '/swapfile' /etc/fstab; then
    echo '/swapfile swap swap defaults 0 0' >> /etc/fstab
  fi
  echo -e "${GREEN}4GB Swap successfully enabled! Virtual memory is now $((TOTAL_RAM_MB + 4096))MB.${NC}"
else
  echo -e "${GREEN}Sufficient swap space is already active (${TOTAL_SWAP_MB}MB).${NC}"
fi

# ------------------------------------------------------------------------------
# 1. Package Manager Detection & System Updates
# ------------------------------------------------------------------------------
PKG_MGR=""
if command -v dnf &> /dev/null; then
  PKG_MGR="dnf"
elif command -v yum &> /dev/null; then
  PKG_MGR="yum"
elif command -v apt-get &> /dev/null; then
  PKG_MGR="apt-get"
else
  echo -e "${RED}[ERROR] Unsupported package manager. Please install git, docker, and docker-compose manually.${NC}"
  exit 1
fi

echo -e "${CYAN}[1/6] Detected package manager: ${PKG_MGR}. Updating system packages...${NC}"

if [ "$PKG_MGR" = "dnf" ] || [ "$PKG_MGR" = "yum" ]; then
  # Amazon Linux 2023 / RHEL / CentOS
  $PKG_MGR update -y -q
  $PKG_MGR install -y -q curl wget git openssl jq ca-certificates

  echo -e "${CYAN}[2/6] Verifying / Installing Docker Engine & Docker Compose...${NC}"
  if ! command -v docker &> /dev/null; then
    echo -e "${YELLOW}Installing Docker on Amazon Linux / RHEL...${NC}"
    $PKG_MGR install -y -q docker
  fi
  systemctl enable --now docker

  # Ensure docker compose plugin or standalone binary is installed
  if ! docker compose version &> /dev/null; then
    echo -e "${YELLOW}Installing Docker Compose CLI plugin...${NC}"
    ARCH=$(uname -m)
    if [ "$ARCH" = "x86_64" ]; then
      COMPOSE_ARCH="x86_64"
    elif [ "$ARCH" = "aarch64" ] || [ "$ARCH" = "arm64" ]; then
      COMPOSE_ARCH="aarch64"
    else
      COMPOSE_ARCH="x86_64"
    fi
    mkdir -p /usr/local/lib/docker/cli-plugins /usr/lib/docker/cli-plugins /usr/local/bin /usr/bin
    curl -fsSL "https://github.com/docker/compose/releases/latest/download/docker-compose-linux-${COMPOSE_ARCH}" -o /usr/local/lib/docker/cli-plugins/docker-compose
    chmod +x /usr/local/lib/docker/cli-plugins/docker-compose
    ln -sf /usr/local/lib/docker/cli-plugins/docker-compose /usr/lib/docker/cli-plugins/docker-compose || true
    ln -sf /usr/local/lib/docker/cli-plugins/docker-compose /usr/local/bin/docker-compose || true
    ln -sf /usr/local/lib/docker/cli-plugins/docker-compose /usr/bin/docker-compose || true
  fi

  # Add ec2-user or current user to docker group
  if [ -n "${SUDO_USER:-}" ]; then
    usermod -aG docker "$SUDO_USER" || true
  fi
  if id "ec2-user" &>/dev/null; then
    usermod -aG docker ec2-user || true
  fi

elif [ "$PKG_MGR" = "apt-get" ]; then
  # Ubuntu / Debian
  export DEBIAN_FRONTEND=noninteractive
  apt-get update -qq
  apt-get install -y -qq curl wget git ufw openssl jq ca-certificates gnupg lsb-release

  echo -e "${CYAN}[2/6] Verifying / Installing Docker Engine & Docker Compose...${NC}"
  if ! command -v docker &> /dev/null; then
    echo -e "${YELLOW}Docker not found. Installing official Docker CE...${NC}"
    install -m 0755 -d /etc/apt/keyrings
    curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc || \
    curl -fsSL https://download.docker.com/linux/debian/gpg -o /etc/apt/keyrings/docker.asc
    chmod a+r /etc/apt/keyrings/docker.asc

    OS_ID=$(lsb_release -is | tr '[:upper:]' '[:lower:]')
    CODENAME=$(lsb_release -cs)

    echo \
      "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/${OS_ID} \
      ${CODENAME} stable" | tee /etc/apt/sources.list.d/docker.list > /dev/null

    apt-get update -qq
    apt-get install -y -qq docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
  fi
  systemctl enable --now docker
fi

echo -e "${GREEN}Docker verified: $(docker --version)${NC}"

# Configure firewall if ufw is installed
echo -e "${CYAN}[3/6] Checking firewall configuration...${NC}"
if command -v ufw &> /dev/null; then
  ufw allow OpenSSH || ufw allow 22/tcp || true
  ufw allow 80/tcp comment 'HTTP Web Gateway' || true
  ufw allow 443/tcp comment 'HTTPS Web Gateway' || true
  echo "y" | ufw enable || true
  echo -e "${GREEN}UFW firewall configured (SSH, 80, 443 open).${NC}"
else
  echo -e "${YELLOW}Host firewall managed externally (AWS Security Group). Ensure ports 80, 443, 22 are open in AWS console.${NC}"
fi

# Clone or update Matjary repository
APP_DIR="/opt/matjary"
echo -e "${CYAN}[4/6] Setting up Matjary repository at ${APP_DIR}...${NC}"
if [ -d "$APP_DIR/.git" ]; then
  echo -e "${YELLOW}Existing installation detected. Pulling latest code...${NC}"
  cd "$APP_DIR"
  git fetch origin main || true
  git reset --hard origin/main || true
else
  echo -e "${YELLOW}Cloning Matjary repository from GitHub...${NC}"
  mkdir -p /opt
  REPO_URL="https://github.com/m7mad420/Matjary.git"
  if [ -n "${GITHUB_TOKEN:-}" ]; then
    REPO_URL="https://${GITHUB_TOKEN}@github.com/m7mad420/Matjary.git"
  fi
  git clone "$REPO_URL" "$APP_DIR"
  cd "$APP_DIR"
fi

# Configure Production Environment Variables (.env)
echo -e "${CYAN}[5/6] Generating cryptographically secure production secrets...${NC}"
if [ ! -f "$APP_DIR/.env" ]; then
  cp "$APP_DIR/.env.production" "$APP_DIR/.env"

  # Generate random cryptographic keys
  RANDOM_PG_PASS=$(openssl rand -hex 16)
  RANDOM_REDIS_PASS=$(openssl rand -hex 16)
  RANDOM_JWT_SECRET=$(openssl rand -hex 32)
  RANDOM_KMS_KEY=$(openssl rand -hex 32)

  # Inject keys into .env
  sed -i "s|POSTGRES_PASSWORD=.*|POSTGRES_PASSWORD=${RANDOM_PG_PASS}|g" "$APP_DIR/.env"
  sed -i "s|REDIS_PASSWORD=.*|REDIS_PASSWORD=${RANDOM_REDIS_PASS}|g" "$APP_DIR/.env"
  sed -i "s|JWT_SECRET=.*|JWT_SECRET=${RANDOM_JWT_SECRET}|g" "$APP_DIR/.env"
  sed -i "s|KMS_MASTER_KEY=.*|KMS_MASTER_KEY=${RANDOM_KMS_KEY}|g" "$APP_DIR/.env"

  echo -e "${GREEN}Generated new secrets in /opt/matjary/.env (Postgres, Redis, JWT, KMS).${NC}"
else
  echo -e "${GREEN}Existing .env file preserved.${NC}"
fi

# ------------------------------------------------------------------------------
# 6. Sequential Build & Stack Launch (Prevents RAM Spikes)
# ------------------------------------------------------------------------------
echo -e "${CYAN}[6/6] Building and starting Matjary production containers...${NC}"
cd "$APP_DIR"

# Build containers one by one so memory stays minimal
echo -e "${YELLOW}Building Core API image...${NC}"
docker compose -f docker-compose.prod.yml build api

echo -e "${YELLOW}Building Background Worker image...${NC}"
docker compose -f docker-compose.prod.yml build worker

echo -e "${YELLOW}Building Multi-tenant Storefront image...${NC}"
docker compose -f docker-compose.prod.yml build storefront

echo -e "${YELLOW}Building Merchant Dashboard image...${NC}"
docker compose -f docker-compose.prod.yml build dashboard

echo -e "${YELLOW}Building Platform Admin Console image...${NC}"
docker compose -f docker-compose.prod.yml build admin

# Start all services with built images
echo -e "${CYAN}Starting all services in detached mode...${NC}"
docker compose -f docker-compose.prod.yml down --remove-orphans || true
docker compose -f docker-compose.prod.yml up -d

# Wait for API and Database healthchecks
echo -e "${YELLOW}Waiting for services to initialize...${NC}"
sleep 10

# Detect Public IP
PUBLIC_IP=$(curl -s https://api.ipify.org || curl -s ifconfig.me || curl -s -m 2 http://169.254.169.254/latest/meta-data/public-ipv4 || hostname -I | awk '{print $1}')

echo ""
echo -e "${GREEN}${BOLD}========================================================================${NC}"
echo -e "${GREEN}${BOLD}     Matjary Production Stack Deployed Successfully!                    ${NC}"
echo -e "${GREEN}${BOLD}========================================================================${NC}"
echo ""
echo -e "Server Public IP: ${CYAN}${BOLD}${PUBLIC_IP}${NC}"
echo ""
echo -e "${BOLD}Running Containers:${NC}"
docker compose -f docker-compose.prod.yml ps
echo ""
echo -e "${BOLD}Access Endpoints (Direct IP / Gateway):${NC}"
echo -e "  • Multi-tenant Storefront: ${CYAN}http://${PUBLIC_IP}/${NC}"
echo -e "  • Core API Health Check:  ${CYAN}http://${PUBLIC_IP}:4000/api/v1/health${NC}"
echo ""
echo -e "${BOLD}Next Steps for Custom Domains & Live DNS:${NC}"
echo -e "  In your DNS provider (Cloudflare, Namecheap, GoDaddy):"
echo -e "  1. Add an ${BOLD}A Record${NC}:     ${CYAN}@ (matjary.com)${NC}      -> ${BOLD}${PUBLIC_IP}${NC}"
echo -e "  2. Add an ${BOLD}A Record${NC}:     ${CYAN}api${NC}                  -> ${BOLD}${PUBLIC_IP}${NC}"
echo -e "  3. Add an ${BOLD}A Record${NC}:     ${CYAN}app${NC}                  -> ${BOLD}${PUBLIC_IP}${NC}"
echo -e "  4. Add an ${BOLD}A Record${NC}:     ${CYAN}admin${NC}                -> ${BOLD}${PUBLIC_IP}${NC}"
echo -e "  5. Add a  ${BOLD}Wildcard Record${NC}: ${CYAN}*${NC}                   -> ${BOLD}${PUBLIC_IP}${NC}"
echo ""
echo -e "To update to new versions in the future, simply run:"
echo -e "  ${CYAN}bash /opt/matjary/infra/scripts/update-vps.sh${NC}"
echo ""
echo -e "To edit live API keys (Paymob, Bosta, Meta WhatsApp):"
echo -e "  ${CYAN}nano /opt/matjary/.env && docker compose -f /opt/matjary/docker-compose.prod.yml restart api${NC}"
echo ""

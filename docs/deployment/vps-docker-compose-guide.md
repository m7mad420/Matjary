# 1-Click Production VPS Deployment Guide (Docker Compose)

This guide walks you through deploying the complete Matjary platform to a single Ubuntu 22.04 / 24.04 VPS (Hetzner Cloud, DigitalOcean Droplet, Linode, or AWS Lightsail) using [`docker-compose.prod.yml`](../../docker-compose.prod.yml).

---

## 1. Prerequisites & Server Sizing

- **Recommended Server:** 2 to 4 vCPUs, 4GB to 8GB RAM, 40GB+ SSD (e.g. Hetzner CPX21 at ~€8/month or DigitalOcean 4GB Droplet at \$24/month).
- **Operating System:** Ubuntu 22.04 LTS or 24.04 LTS.
- **DNS Records:** Point your domain to your server's public IPv4 address:
  - `A` record: `matjary.com` → `YOUR_SERVER_IP`
  - `CNAME` record: `*.matjary.com` → `matjary.com`
  - `CNAME` record: `api.matjary.com` → `matjary.com`
  - `CNAME` record: `app.matjary.com` → `matjary.com`
  - `CNAME` record: `admin.matjary.com` → `matjary.com`

---

## 1. Quick Start: Automated 1-Click Bootstrap (Fastest)

If you have a fresh Ubuntu or Debian server, simply log in as `root` and run this single command:

```bash
curl -fsSL https://raw.githubusercontent.com/m7mad420/Matjary/main/infra/scripts/bootstrap-vps.sh | bash
```

**What this automated command handles for you in < 3 minutes:**
1. Installs official Docker Engine and Docker Compose plugin.
2. Configures UFW firewall (SSH, HTTP port 80, HTTPS port 443).
3. Clones the repository to `/opt/matjary`.
4. Generates high-entropy cryptographic keys (`JWT_SECRET`, `KMS_MASTER_KEY`, `POSTGRES_PASSWORD`, `REDIS_PASSWORD`) and writes `/opt/matjary/.env`.
5. Builds and launches all 8 production containers.
6. Displays your server public IP and DNS setup instructions.

---

## 2. Manual Step-by-Step Server Setup (Alternative)

### Step 1: Connect to your server and install Docker
```bash
ssh root@YOUR_SERVER_IP

# Update system packages
apt update && apt upgrade -y

# Install Docker & Docker Compose plugin
curl -fsSL https://get.docker.com -o get-docker.sh
sh get-docker.sh
apt install -y docker-compose-plugin git curl ufw

# Configure Firewall (Allow SSH, HTTP, and HTTPS)
ufw allow OpenSSH
ufw allow 80/tcp
ufw allow 443/tcp
ufw enable
```

### Step 2: Clone the Matjary repository
```bash
git clone https://github.com/m7mad420/Matjary.git /opt/matjary
cd /opt/matjary
```

### Step 3: Configure Production Environment Variables
```bash
cp .env.production .env

# Generate secure random secrets
KMS_KEY=$(openssl rand -hex 32)
JWT_SECRET=$(openssl rand -hex 64)
PG_PASS=$(openssl rand -hex 24)
REDIS_PASS=$(openssl rand -hex 24)

# Replace generated secrets in .env
sed -i "s/matjary_production_kms_envelope_key_32_bytes_min!/$KMS_KEY/g" .env
sed -i "s/matjary_production_jwt_signing_secret_super_secure_key!/$JWT_SECRET/g" .env
sed -i "s/generate_a_strong_password_here_min_32_chars!/$PG_PASS/g" .env
sed -i "s/generate_a_strong_redis_password_min_32_chars!/$REDIS_PASS/g" .env
```

### Step 4: Build & Launch the Production Stack
```bash
docker compose -f docker-compose.prod.yml up -d --build
```

### Step 5: Verify Running Services
```bash
docker compose -f docker-compose.prod.yml ps
```
You should see all 8 containers healthy and running:
- `matjary-prod-postgres` (Port 5432)
- `matjary-prod-redis` (Port 6379)
- `matjary-prod-api` (Port 4000)
- `matjary-prod-worker`
- `matjary-prod-storefront` (Port 3000)
- `matjary-prod-dashboard`
- `matjary-prod-admin`
- `matjary-prod-gateway` (Port 80)

---

## 3. SSL Termination with Cloudflare (Zero Server Overhead)

The simplest and most secure way to handle SSL for `*.matjary.com` is to use **Cloudflare** as your DNS & Proxy:
1. In Cloudflare Dashboard, set SSL/TLS encryption mode to **Full (strict)** or **Full**.
2. Enable the **Proxy (Orange Cloud)** for:
   - `matjary.com`
   - `*.matjary.com`
   - `api.matjary.com`
   - `app.matjary.com`
   - `admin.matjary.com`
3. Cloudflare will automatically terminate HTTPS, protect against DDoS attacks, and route requests to your VPS on port 80.

---

## 4. Maintenance Commands

- **View Live API Logs:**
  ```bash
  docker logs -f matjary-prod-api
  ```
- **View Live Worker Logs:**
  ```bash
  docker logs -f matjary-prod-worker
  ```
- **Restart Services after Code Updates:**
  ```bash
  git pull origin main
  docker compose -f docker-compose.prod.yml up -d --build
  ```
- **Backup Database:**
  ```bash
  docker exec -t matjary-prod-postgres pg_dumpall -U matjary_prod > backup_$(date +%Y%m%d_%H%M%S).sql
  ```


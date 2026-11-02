# Live Third-Party Provider Credentials Injection Checklist

This document provides step-by-step instructions for injecting live production keys for Egyptian providers (Paymob, Bosta, Meta WhatsApp, and SMS) into your deployment.

---

## 1. Paymob Egypt (Online Payments)

### Required Credentials:
- `PAYMOB_API_KEY`: Found in Paymob Dashboard → Settings → Account Info.
- `PAYMOB_HMAC_SECRET`: Found in Paymob Dashboard → Settings → Account Info.
- `PAYMOB_MERCHANT_ID`: Your live numeric merchant ID.
- `PAYMOB_INTEGRATION_ID_CARD`: Live Card integration ID (Visa / Mastercard / Meeza).
- `PAYMOB_INTEGRATION_ID_WALLET`: Mobile Wallets integration ID (Vodafone Cash, Orange, etc.).
- `PAYMOB_INTEGRATION_ID_FAWRY`: Fawry Pay integration ID.

### Webhook URL Configuration:
In your Paymob Portal, navigate to **Payment Integrations** → Select each integration → **Transaction Processed Callback**:
- Set Callback URL to: `https://api.matjary.com/api/v1/payments/webhook/paymob`
- Method: `POST`

---

## 2. Bosta Courier API (Logistics & AWBs)

### Required Credentials:
- `BOSTA_API_KEY`: Found in Bosta Business Dashboard → Settings → API Integration.

### Webhook URL Configuration:
In Bosta Portal → **Webhooks**:
- Set Delivery Update Webhook URL to: `https://api.matjary.com/api/v1/shipping/webhook/bosta`
- Subscribed Events: `Package Delivered`, `Package Terminated`, `Package Returned to Business`, `Delivery Exception`.

---

## 3. Meta WhatsApp Cloud API (Automated COD & Notifications)

### Required Credentials:
- `WHATSAPP_TOKEN`: Permanent System User Token with `whatsapp_business_messaging` permission.
- `WHATSAPP_PHONE_ID`: 15-digit Phone Number ID from WhatsApp App Dashboard.
- `WA_APP_SECRET`: App Secret from Meta Developer Console → App Settings → Basic.

### Webhook URL Configuration:
In Meta Developer Console → **WhatsApp** → **Configuration**:
- Callback URL: `https://api.matjary.com/api/v1/whatsapp/webhook`
- Verify Token: Matches your configured `WHATSAPP_VERIFY_TOKEN` (default: `matjary-wa-verify-token`)
- Subscribed Webhook Fields: `messages`, `message_template_status_update`.

---

## 4. Egyptian SMS Gateway (Mobile OTP)

### Required Credentials:
- `SMS_GATEWAY_KEY`: Live API authentication token from aggregator (e.g. VictoryLink, CEQUENS, or Infobip).
- `SMS_SENDER_ID`: `Matjary` (pre-approved with Egyptian NTRA and operators: Vodafone, Orange, e&, WE).

---

## 5. How to Inject Credentials in Production

### For Docker Compose / VPS:
Update `/opt/matjary/.env` and restart the API container:
```bash
# Update .env with nano or vim
nano /opt/matjary/.env

# Restart only the API container without affecting database or redis
docker compose -f docker-compose.prod.yml restart api
```

### For Railway / Render:
1. Open your project dashboard.
2. Go to the `api` service → **Variables**.
3. Add or update the variables (`PAYMOB_API_KEY`, `BOSTA_API_KEY`, etc.).
4. Click **Deploy / Save Changes**. The service will perform a zero-downtime rolling restart.


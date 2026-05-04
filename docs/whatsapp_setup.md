# WhatsApp Cloud API Setup

## 1. Create a Meta App

1. Go to [developers.facebook.com](https://developers.facebook.com)
2. Click **My Apps → Create App**
3. Select **Business** as the app type
4. Fill in app name (e.g. "Pragma Alerts") and business account
5. Click **Create App**

## 2. Add WhatsApp Product

1. In your app dashboard, click **Add Product**
2. Find **WhatsApp** and click **Set Up**

## 3. Get Your Credentials (Sandbox)

Under **WhatsApp → API Setup**:

- **Temporary access token** (valid 24 hours): copy this → `WHATSAPP_TOKEN`
- **Phone Number ID**: shown below the token → `WHATSAPP_PHONE_NUMBER_ID`

Add both to `backend/.env`:

```
WHATSAPP_TOKEN=EAAxxxxxxxxxxxxxxx
WHATSAPP_PHONE_NUMBER_ID=1234567890123456
```

## 4. Sandbox Testing

Meta provides a test phone number for sandbox. To receive messages:

1. Your recipient's WhatsApp must send an opt-in message to the test number first
2. You can register up to **5 recipient numbers** in sandbox mode
3. Use the **Send and Receive** panel in Meta App Dashboard to test

## 5. Token Refresh

Temporary tokens expire in **24 hours**. For development, regenerate in the dashboard.

For production, create a **permanent system user token**:
1. Go to **Meta Business Manager → Settings → System Users**
2. Create a system user and assign it as Admin of the WhatsApp Business Account
3. Generate a non-expiring token with `whatsapp_business_messaging` permission

## 6. Production Requirements

Production use requires:
- **Meta Business Verification** — submit business documents at business.facebook.com
- A **dedicated phone number** (cannot reuse a personal WhatsApp number)
- WhatsApp Business Account (WABA) verification

These are formal processes that typically take 5–14 business days.

## 7. Message Format

Pragma uses text messages only (no templates required for direct messaging).
Template messages (for marketing) require additional Meta approval.

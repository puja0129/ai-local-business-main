# Complete Production Deployment Guide — AI Local Business Platform

This guide provides step-by-step instructions to deploy the **AI Local Business** platform to **Vercel** with full PostgreSQL database migrations, Google Business Profile OAuth, Meta WhatsApp Cloud API, Cloudinary media storage, and Google Places API.

---

## 1. Prerequisites Checklist
- [x] GitHub Repository with latest `main` branch
- [x] Vercel Account linked to your GitHub
- [x] Supabase or Neon PostgreSQL connection URL
- [x] Google Cloud Console Project (with Google Business Profile API & Places API enabled)
- [x] Meta Developer App (with WhatsApp Product enabled)
- [x] Cloudinary Account (Cloud Name, API Key, API Secret)
- [x] Google AI Studio Gemini API Key

---

## 2. Push Code to GitHub

```bash
git add .
git commit -m "feat: complete Phase 1-6 foundation, GBP, rankings, website, WhatsApp, and crons"
git push origin main
```

---

## 3. Import Project into Vercel

1. Go to your [Vercel Dashboard](https://vercel.com/dashboard).
2. Click **"Add New..."** → **"Project"**.
3. Select your repository `ai-local-business-main` (or equivalent).
4. **Framework Preset**: Next.js.
5. **Root Directory**: `./` (default).
6. **Build Command**: `prisma migrate deploy && next build`
7. **Install Command**: `npm install` (Note: `"postinstall": "prisma generate"` automatically runs to generate the Prisma client).

---

## 4. Configure Production Environment Variables in Vercel

Under **Project Settings** → **Environment Variables**, add the following variables for **Production, Preview, and Development**:

| Variable Name | Example Value / Description | Required For |
| :--- | :--- | :--- |
| `DATABASE_URL` | `postgresql://postgres:[PASSWORD]@[HOST]:5432/postgres?sslmode=require` | Prisma Database & Migrations |
| `DIRECT_URL` | `postgresql://postgres:[PASSWORD]@[HOST]:5432/postgres?sslmode=require` | Prisma Direct Connection |
| `NEXTAUTH_SECRET` | 32-character random hex string (`openssl rand -hex 32`) | NextAuth Session Encryption |
| `AUTH_SECRET` | Same random hex string as `NEXTAUTH_SECRET` | NextAuth v5 Beta Auth Secret |
| `NEXTAUTH_URL` | `https://YOUR-APP.vercel.app` (Your live Vercel domain) | OAuth Redirect Validation |
| `APP_URL` | `https://YOUR-APP.vercel.app` (Your live Vercel domain) | Public Funnel Links & Webhooks |
| `GOOGLE_CLIENT_ID` | `...apps.googleusercontent.com` | Google OAuth Login & GBP Access |
| `GOOGLE_CLIENT_SECRET` | `GOCSPX-...` | Google OAuth Client Secret |
| `GEMINI_API_KEY` | `AIzaSy...` (from Google AI Studio) | 24/7 AI Receptionist, Review Replies |
| `GOOGLE_PLACES_API_KEY` | `AIzaSy...` (with Places API New enabled) | 5x5 Grid Rankings & Competitor Radar |
| `CRON_SECRET` | Strong secret token (e.g. `cron_secret_prod_secure_2026`) | Securing `/api/cron/*` endpoints |
| `CLOUDINARY_CLOUD_NAME` | Your Cloudinary Cloud Name | Media Studio & Catalog Images |
| `CLOUDINARY_API_KEY` | Your Cloudinary API Key | Media Studio & Catalog Images |
| `CLOUDINARY_API_SECRET` | Your Cloudinary API Secret | Server-side image/video uploads |
| `WHATSAPP_ACCESS_TOKEN` | Meta System User permanent token | Meta WhatsApp Cloud API (v21.0) |
| `WHATSAPP_PHONE_NUMBER_ID` | 15-digit Phone Number ID from Meta | Meta WhatsApp Cloud API |
| `WHATSAPP_BUSINESS_ACCOUNT_ID` | 15-digit WABA ID from Meta | Templates & Broadcasts |
| `WHATSAPP_WEBHOOK_VERIFY_TOKEN` | `meta_verify_token_secure` | Webhook verification challenge |
| `WHATSAPP_APP_SECRET` | Meta App Secret | HMAC-SHA256 signature verification |
| `NEXT_PUBLIC_EMBEDDED_SIGNUP` | `false` | Embedded Signup feature flag |

---

## 5. Configure Google Cloud OAuth Redirect URI

1. Open [Google Cloud Console](https://console.cloud.google.com/apis/credentials).
2. Select your OAuth 2.0 Client ID for Web Application.
3. Under **Authorized JavaScript origins**, add:
   - `https://YOUR-APP.vercel.app`
4. Under **Authorized redirect URIs**, add:
   - `https://YOUR-APP.vercel.app/api/auth/callback/google`
5. Save changes.

---

## 6. Configure Meta WhatsApp Cloud Webhook

1. Open [Meta for Developers](https://developers.facebook.com/apps).
2. Select your App → **WhatsApp** → **Configuration**.
3. Under **Webhook**, click **Edit**:
   - **Callback URL**: `https://YOUR-APP.vercel.app/api/whatsapp/webhook`
   - **Verify token**: Value of your `WHATSAPP_WEBHOOK_VERIFY_TOKEN` (e.g. `meta_verify_token_secure`)
4. Click **Verify and Save**.
5. Under **Webhook fields**, click **Manage**:
   - Subscribe to: `messages`, `message_deliveries`, `message_reads`.

---

## 7. Verify Live Production Deploy

1. Open `https://YOUR-APP.vercel.app/api/health` to confirm database connectivity.
2. Log in with Google via `https://YOUR-APP.vercel.app/login`.
3. Open **Settings & APIs** (`/settings`):
   - Click **"Test connection"** on each service:
     - **Database**: Green Connected
     - **Google Gemini**: Green Connected
     - **Google OAuth / GBP**: Active session
     - **Google Places API**: Green Connected
     - **Cloudinary**: Green Connected
     - **WhatsApp Cloud API**: Green Connected
4. Test the **Public Review Funnel**:
   - Visit `https://YOUR-APP.vercel.app/review/radha-krishna-marketing`
   - Test AI text improvement and "Copy & Post on Google" button.
5. Test the **Generated Local Website**:
   - Visit `https://YOUR-APP.vercel.app/site/radha-krishna-marketing`
   - Test "Regenerate with Gemini" button and sticky WhatsApp button.
6. Verify **Cron Automations**:
   - Check `https://YOUR-APP.vercel.app/automations` to verify recent ActivityLog runs.

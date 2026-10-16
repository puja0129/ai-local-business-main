# Google Business Profile Automation SaaS — Production Upgrade & Integration Report

## 1. Executive Summary
Your application (**WhatsApp SaaS / AI Local Business**) has been upgraded into a production-ready **Google Business Profile (GBP) Automation SaaS** platform with:
1. **Google OAuth Error 403 Diagnostics & Resolution**: Complete diagnosis of the "Access blocked: WhatsApp SaaS has not completed verification" error, step-by-step resolution for testing, and the production Google App Verification roadmap.
2. **PostgreSQL Database with Prisma ORM**: Enterprise data model with 12 tables covering multi-tenant users, encrypted tokens, accounts, locations, reviews, replies, posts, metrics, automation rules, approvals, and audit trails.
3. **Server-Side Token Security**: AES-256-GCM authenticated encryption for access and refresh tokens.
4. **n8n Workflow Automation Layer**: 7 separate, importable n8n workflows (`n8n/workflows/`) with authenticated HMAC/Bearer webhooks and idempotency protection.
5. **Real-Data Dashboard & Multi-Location Switcher**: Live synchronization of business details, operating hours, Voice of Merchant verification, reviews, media, and performance analytics.

---

## 2. Resolving Google OAuth Error 403 (access_denied)

### Root Cause Analysis
In your screenshot, Google displays:
> *"Access blocked: WhatsApp SaaS has not completed the Google verification process. The app is currently being tested and can only be accessed by developer-approved testers... Error 403: access_denied. Account: darshikpatel10@gmail.com"*

**Why this happens:**
- Your Google Cloud project (Project Number `163104368363`) has its OAuth Consent Screen set to **Publishing Status: "Testing"**.
- In Testing mode, Google **strictly blocks** any user who is not explicitly listed in the **"Test users"** table in Google Cloud Console.
- Because `darshikpatel10@gmail.com` was not yet added to that list, Google's auth servers reject the login before presenting the consent screen.

### 60-Second Resolution (Development & Testing)
1. Open the [Google Cloud Console OAuth Consent Screen](https://console.cloud.google.com/apis/credentials/consent).
2. Ensure project **WhatsApp SaaS** (or Project ID `163104368363`) is selected in the top project dropdown.
3. Scroll down to the **Test users** section.
4. Click **+ ADD USERS**.
5. Enter: `darshikpatel10@gmail.com` (and any other test accounts).
6. Click **SAVE**.
7. Return to [http://localhost:3000/login](http://localhost:3000/login) and click **Connect Google Account**. You will now see the Google consent screen immediately!

### Production Verification Requirements (For Public Launch)
When launching for public clients (so any client can sign in without being manually added as a test user):
1. On the OAuth consent screen, click **"PUBLISH APP"**.
2. Because the application requests `https://www.googleapis.com/auth/business.manage` (a sensitive/restricted scope), Google requires an **App Verification Submission**:
   - **Domain Verification**: Add and verify your domain in [Google Search Console](https://search.google.com/search-console).
   - **Legal Pages**: Publicly accessible Privacy Policy and Terms of Service URLs.
   - **YouTube Demo Video**: A 60–90 second unlisted YouTube video showing:
     - The OAuth login flow with the client ID clearly visible in the browser address bar.
     - The consent screen showing the requested scopes.
     - How the application uses the Business Profile data (viewing reviews, generating AI replies, publishing posts).
   - **Business Justification**: Explanation of why your platform requires `business.manage` to manage reviews and posts on behalf of the merchant.
3. Google reviews and approves the application within 2–5 business days.

---

## 3. Technology Stack & Database Architecture

```mermaid
graph TD
    Client[Browser / Client] --> NextApp[Next.js 14 App & API Routes]
    NextApp --> OAuth[Google OAuth 2.0 with AES-256-GCM Encryption]
    NextApp --> GBP[Official Google Business Profile APIs]
    NextApp --> Prisma[Prisma ORM & PostgreSQL]
    NextApp --> Webhook[Authenticated Webhook /api/n8n/webhooks]
    Webhook <--> N8N[n8n Workflow Engine]
    N8N --> OpenAI[OpenAI / AI Engine]
```

### Prisma PostgreSQL Models (`prisma/schema.prisma`)
- **`User`** & **`Account`**: NextAuth authentication with encrypted token fields.
- **`GoogleAccount`**: Discovered merchant accounts (`accounts/{id}`) with role and status.
- **`GoogleLocation`**: Multi-location storefronts with category, address, coordinates, hours, and Voice of Merchant status.
- **`Review`** & **`ReviewReply`**: Customer reviews, ratings, AI sentiment, approval status, and published timestamps.
- **`Post`**: Google Business updates with summaries, CTAs, image prompts, and GBP post IDs.
- **`PerformanceReport`**: 30-day time-series metrics (Impressions, Clicks, Calls, Directions).
- **`AutomationRule`**, **`AutomationRun`**, **`AutomationApproval`**: Rules, forensic step logs, and human-in-the-loop approval queue.
- **`N8nWebhookExecution`**: Idempotent webhook tracking (`x-idempotency-key`) preventing duplicate actions.

---

## 4. n8n Workflows Included (`n8n/workflows/`)

| Workflow File | Functionality | Trigger |
| :--- | :--- | :--- |
| `A_gbp_account_location_sync.json` | Discovers accounts & locations via Google Account Management & Business Info APIs. | Schedule (Every 12h) / Webhook |
| `B_scheduled_review_sync.json` | Fetches new and unreplied reviews from official GBP Reviews API. | Hourly Schedule / Webhook |
| `C_ai_review_reply_and_approval.json` | Classifies sentiment, crafts 30–60 word reply, queues for approval. | Review Ingestion Trigger |
| `D_publish_approved_reply.json` | Publishes approved reply to GBP API (`PUT .../reviews/{id}/reply`) idempotently. | Approval Webhook |
| `E_ai_post_generation_and_publishing.json` | Generates SEO-optimized Google posts with CTA and image concept, publishes via Local Posts API. | Weekly Schedule / Webhook |
| `F_scheduled_performance_sync.json` | Pulls 30-day performance analytics from Google Performance API. | Daily Midnight Schedule |
| `G_error_notification_and_retry.json` | Dead-letter queue handling 401 token expiration, 429 rate limits, and audit logs. | Workflow Catch Node |

---

## 5. Security & Multi-Tenant Isolation

1. **Server-Side Token Encryption (`lib/crypto.ts`)**:
   - Access and refresh tokens are encrypted using **AES-256-GCM** before persistence.
   - Client secrets and encryption keys are strictly kept server-side.
2. **Account Isolation**:
   - Every database query and business store lookup is keyed strictly by the authenticated user's session (`userEmail` / `userId`).
   - Switching or disconnecting accounts purges that user's session and triggers Google's account chooser (`prompt: "select_account consent"`).
3. **Webhook Security**:
   - Requests between Next.js and n8n require `x-n8n-auth-token: <N8N_WEBHOOK_SECRET>` or HMAC SHA-256 signature verification.
   - Requests include `x-idempotency-key` to prevent duplicate processing.

# n8n Workflow Orchestration for Google Business Profile SaaS

This directory contains production-ready, importable n8n workflows designed to orchestrate background synchronization, AI review replies, automated posting, and performance report ingestion.

---

## 1. Workflows Included

| Workflow File | Purpose | Triggers |
| :--- | :--- | :--- |
| **`A_gbp_account_location_sync.json`** | Discovers accounts & locations via Google Account Management & Business Information APIs. | Every 12 hours / On-demand webhook |
| **`B_scheduled_review_sync.json`** | Fetches new and unreplied customer reviews from official GBP Reviews API. | Hourly schedule / Webhook |
| **`C_ai_review_reply_and_approval.json`** | Analyzes review sentiment via OpenAI (`gpt-4o-mini`) and queues draft for owner approval or auto-publishes. | Triggered by new review ingestion |
| **`D_publish_approved_reply.json`** | Publishes human-approved reply to Google Business Profile Reviews API with idempotency. | Approval confirmation webhook |
| **`E_ai_post_generation_and_publishing.json`** | Generates SEO-optimized Google posts with call-to-action and image prompt, publishing via Local Posts API. | Weekly schedule / Manual webhook |
| **`F_scheduled_performance_sync.json`** | Pulls 30-day time-series analytics (Impressions, Clicks, Calls, Directions) from GBP Performance API. | Daily midnight schedule |
| **`G_error_notification_and_retry.json`** | Dead-letter queue handling token expiration (401), rate limits (429), and audit logging. | Error triggers across workflows |

---

## 2. Environment Variables in n8n

Configure the following variables in your n8n environment (or `.env` file):

```bash
# Next.js Application URL
APP_BASE_URL=http://localhost:3000

# Shared Secret for Authenticated Webhooks (Must match N8N_WEBHOOK_SECRET in .env.local)
N8N_WEBHOOK_SECRET=n8n-secure-wh-secret-key-9876543210

# Default User Email for Scheduled Workflows
DEFAULT_SYNC_USER=darshikpatel10@gmail.com

# OpenAI API Key (if using direct n8n OpenAI node)
OPENAI_API_KEY=your_openai_api_key_here
```

---

## 3. How to Import Workflows into n8n

1. Open your n8n Dashboard (e.g. `http://localhost:5678`).
2. Click **Workflows** in the left sidebar.
3. Click the **+ Add Workflow** button.
4. Click the three dots `...` in the top right corner and select **Import from File**.
5. Select any of the JSON files in `n8n/workflows/`.
6. Click **Save** and toggle the workflow to **Active**.

---

## 4. Webhook Security & Idempotency

- All HTTP requests to `/api/n8n/webhooks` must include the header:
  `x-n8n-auth-token: <N8N_WEBHOOK_SECRET>` or `Authorization: Bearer <N8N_WEBHOOK_SECRET>`.
- Workflows that perform write actions send an `x-idempotency-key` header to prevent duplicate review replies or duplicate posts in case of network retries.

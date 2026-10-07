# AI Local Business

> **"Manage your local business with AI."**
> A complete, production-ready full-stack SaaS platform designed for local businesses to streamline Google Business Profile management, reputation, AI marketing, search rankings, and Meta WhatsApp customer automations.

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Complete Project File Index](#2-complete-project-file-index)
3. [Architecture](#3-architecture)
4. [Tech Stack](#4-tech-stack)
5. [Supabase Setup & Storage](#5-supabase-setup--storage)
6. [Database Migrations & Schema](#6-database-migrations--schema)
7. [OpenAI Setup & Services](#7-openai-setup--services)
8. [Google Business Profile Integration](#8-google-business-profile-integration)
9. [Meta WhatsApp Business Cloud API Setup](#9-meta-whatsapp-business-cloud-api-setup)
10. [Environment Variables](#10-environment-variables)
11. [Demo Mode Architecture](#11-demo-mode-architecture)
12. [Local Development](#12-local-development)
13. [Vercel Deployment](#13-vercel-deployment)
14. [API Limitations & Error Handling](#14-api-limitations--error-handling)
15. [Security Architecture](#15-security-architecture)
16. [WhatsApp Policy & Anti-Spam Guidelines](#16-whatsapp-policy--anti-spam-guidelines)
17. [Production Readiness Checklist](#17-production-readiness-checklist)
18. [Future Roadmap & Improvements](#18-future-roadmap--improvements)

---

## 1. Project Overview

**AI Local Business** is an all-in-one AI operating system for service-based local businesses (salons, spas, clinics, restaurants, and professional services).

### Core Capabilities:
- **AI Review Reply**: Tone-aware (Professional, Friendly, Warm, Premium, Short, Apologetic) response generator with multi-step approval workflow.
- **AI Media Studio**: Drag-and-drop image/video manager, DALL-E 3 commercial image generation, and short-form video reel storyboard concepts.
- **Competitor Analysis**: Head-to-head benchmarking against local competitors (ratings, review velocity, photos, activity levels) with actionable AI diagnosis.
- **Local Ranking Tracking**: Keyword position monitoring with 8-week historical Recharts progression and provider abstraction (`RankingProvider`).
- **Profile Score Optimization**: Internal 0-100 heuristic scoring engine breaking down Reviews, Responses, Photos, Business Info, Services, Posts, and Activity with direct action CTAs.
- **AI Website Generator**: Instant structured JSON website generator with multi-viewport live previews (Desktop 1440px, Tablet 768px, Mobile 375px) and natural SEO metadata generation.
- **WhatsApp Business Suite**: 24/7 AI Concierge grounded strictly in verified business information, interactive booking flow, Meta-compliant broadcast campaigns, and WhatsApp Commerce Catalog sync.

---

## 2. Complete Project File Index

Below is the directory map of the codebase and the role of each file:

```
├── app/
│   ├── (auth)/
│   │   └── login/page.tsx               # Authentication & Google OAuth Sign-in
│   ├── (dashboard)/
│   │   ├── layout.tsx                   # Master responsive dashboard shell & header
│   │   ├── dashboard/                   # Main KPI Dashboard
│   │   │   ├── page.tsx
│   │   │   └── dashboard-client.tsx     # KPI cards, review activity charts & quick actions
│   │   ├── reviews/                     # AI Review Reply Module
│   │   │   ├── page.tsx
│   │   │   ├── reviews-client.tsx       # Rating filter tabs & sync actions
│   │   │   └── review-card.tsx          # Multi-tone AI generator, approval & timeline
│   │   ├── media/                       # AI Media & Video Studio
│   │   │   ├── page.tsx
│   │   │   └── media-client.tsx         # Uploads, DALL-E image gen & video reel concepts
│   │   ├── competitors/                 # Competitor Analysis & Benchmarking
│   │   │   ├── page.tsx
│   │   │   └── competitors-client.tsx   # Head-to-head comparison cards, charts & AI SWOT
│   │   ├── rankings/                    # Local Search Rank Tracker
│   │   │   ├── page.tsx
│   │   │   └── rankings-client.tsx      # Keyword tracker & 8-week historical line charts
│   │   ├── profile-score/               # Profile Health Score & Action Center
│   │   │   ├── page.tsx
│   │   │   └── profile-score-client.tsx # Circular gauge (82/100), breakdown & action CTAs
│   │   ├── website-generator/           # AI Multi-Viewport Website Generator
│   │   │   ├── page.tsx
│   │   │   ├── website-generator-client.tsx # Form parameters, SEO metadata & controls
│   │   │   └── website-preview.tsx      # Live Desktop/Tablet/Mobile responsive preview
│   │   ├── whatsapp/                    # Complete Meta WhatsApp Suite
│   │   │   ├── page.tsx
│   │   │   └── whatsapp-client.tsx      # Inbox, AI chat, Bookings, Broadcasts & Catalog
│   │   ├── posts/                       # Google Business Profile Posts
│   │   │   ├── page.tsx
│   │   │   └── posts-client.tsx         # Post copywriter & local update scheduler
│   │   ├── automations/                 # Auto-Pilot Hub
│   │   │   ├── page.tsx
│   │   │   └── automations-client.tsx   # Google + WhatsApp auto-pilot review booster
│   │   └── settings/                    # Platform Settings & API Status
│   │       └── page.tsx                 # Integration connection status & masked API keys
│   └── api/                             # Server-Side API Controllers
│       ├── ai/
│       │   ├── generate-reply/route.ts   # Tone-aware review reply API
│       │   ├── generate-image/route.ts   # DALL-E 3 commercial image generation API
│       │   ├── video-concept/route.ts    # Short-form video reel storyboard API
│       │   └── analyze-competitors/route.ts # AI competitor SWOT diagnosis API
│       ├── reviews/
│       │   └── publish-reply/route.ts   # Google Review reply publisher (GBP API / Demo)
│       ├── website/
│       │   └── generate/route.ts        # Structured JSON website & SEO copy API
│       ├── automations/
│       │   ├── route.ts                 # List & create automations API
│       │   ├── [id]/route.ts            # Get, update & delete automation
│       │   ├── [id]/run-now/route.ts    # On-demand Run Now execution engine
│       │   ├── [id]/toggle/route.ts     # Status toggle (active <-> paused)
│       │   ├── approvals/route.ts       # Pending human review drafts queue
│       │   ├── approvals/[id]/publish/route.ts # 1-click Approve & Publish to Google
│       │   ├── approvals/[id]/reject/route.ts  # Dismiss / reject draft
│       │   ├── runs/route.ts            # Forensic step-by-step execution history
│       │   ├── stats/route.ts           # Automation aggregate KPIs
│       │   └── cron/route.ts            # Scheduled automation runner endpoint
│       ├── posts/
│       │   └── generate/route.ts        # GBP local post generator API
│       ├── whatsapp/
│       │   ├── webhook/route.ts         # Meta Webhook GET challenge & POST parser
│       │   ├── send-message/route.ts    # AI concierge & manual messaging API
│       │   ├── book-appointment/route.ts# Booking scheduler & template confirmation API
│       │   ├── broadcast/route.ts       # Meta-compliant broadcast campaign API
│       │   └── sync-catalog/route.ts    # Meta Commerce Catalog sync API
│       └── auth/[...nextauth]/route.ts  # NextAuth v5 authentication handlers
├── lib/
│   ├── ai/                              # Modular AI Service Layer
│   │   ├── openai.ts                    # Central OpenAI client & key validation
│   │   ├── review-reply.ts              # Tone & language prompt engineering
│   │   ├── post-generator.ts            # Google Business update prompt builder
│   │   ├── image-assistant.ts           # Commercial photography prompt generator
│   │   ├── video-concept.ts             # 15s-60s video storyboard & script engine
│   │   ├── competitor-analysis.ts       # Competitor benchmark & action engine
│   │   ├── website-generator.ts         # Structured JSON website copywriter
│   │   └── whatsapp-assistant.ts        # Grounded 24/7 AI receptionist (zero hallucinations)
│   ├── scoring/
│   │   └── profile-score.ts             # 0-100 heuristic scoring engine across 7 categories
│   ├── services/
│   │   ├── automation-service.ts        # Google Business Profile Automation Engine
│   │   ├── ranking-service.ts           # RankingProvider interface (Demo & Real)
│   │   ├── storage-service.ts           # Media validation & Supabase Storage upload
│   │   └── audit-service.ts             # Centralized audit logger for AI & messaging actions
│   ├── whatsapp/
│   │   ├── client.ts                    # Meta WhatsApp Cloud API REST client
│   │   ├── messages.ts                  # Outbound text & template message dispatchers
│   │   ├── templates.ts                 # Booking confirmation & reminder templates
│   │   ├── webhooks.ts                  # Webhook verification & HMAC SHA256 validation
│   │   └── catalog.ts                   # Meta Commerce Manager catalog synchronization
│   ├── auth.ts                          # NextAuth Google Provider with GBP scopes
│   ├── google-business.ts               # Google Business Profile REST API client (v4/v1)
│   ├── demo-data.ts                     # Centralized realistic seed data for ABC Salon
│   ├── supabase.ts                      # Supabase client setup
│   └── utils.ts                         # Tailwind CSS styling utilities & date helpers
├── components/
│   ├── sidebar.tsx                      # Unified navigation sidebar with section grouping
│   ├── demo-banner.tsx                  # Transparent Demo Mode indicator banner
│   ├── score-gauge.tsx                  # Circular SVG score gauge component
│   ├── star-rating.tsx                  # Interactive 1-5 star rating component
│   └── ui/                              # Radix UI styled primitives
│       ├── button.tsx
│       ├── card.tsx
│       ├── badge.tsx
│       ├── input.tsx
│       ├── textarea.tsx
│       ├── select.tsx
│       ├── tabs.tsx
│       ├── progress.tsx
│       └── label.tsx
├── supabase/
│   └── schema.sql                       # Full PostgreSQL database schema with RLS
├── types/
│   └── index.ts                         # Complete TypeScript definitions for all modules
├── .env.example                         # Environment variables configuration template
└── README.md                            # Comprehensive platform documentation
```

---

## 3. Architecture

```
                                  +-----------------------+
                                  |   Next.js 14 App      |
                                  | (App Router / React)  |
                                  +-----------+-----------+
                                              |
                     +------------------------+------------------------+
                     |                        |                        |
            +--------v--------+      +--------v--------+      +--------v--------+
            |  AI Services    |      | Service Layer   |      | WhatsApp Engine |
            |  (/lib/ai/)     |      | (/lib/services/)|      | (/lib/whatsapp/)|
            +--------+--------+      +--------+--------+      +--------+--------+
                     |                        |                        |
             OpenAI GPT-4o-mini       Supabase Database        Meta Cloud API
             & DALL-E 3 Generative    & Storage Buckets        (v20.0 Graph API)
```

- **Client Layer**: Server & Client React components using Tailwind CSS and Radix UI primitives.
- **Server API Routes**: Next.js API Routes acting as secure backend controllers.
- **AI Abstraction Layer (`lib/ai/`)**: Encapsulated prompt templates and zero-hallucination guardrails.
- **Database & Storage**: PostgreSQL schema with Row Level Security (RLS) on Supabase.

---

## 4. Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript 5
- **Styling**: Tailwind CSS & Lucide Icons
- **UI Components**: Radix UI Primitives (`@radix-ui/*`)
- **Data Visualization**: Recharts
- **Authentication**: Auth.js / NextAuth v5
- **Database**: Supabase PostgreSQL with RLS
- **Storage**: Supabase Storage (`business-media` bucket)
- **AI Engine**: OpenAI API (`gpt-4o-mini`, `dall-e-3`)
- **Messaging**: Meta WhatsApp Business Cloud API (Graph API v20.0)

---

## 5. Supabase Setup & Storage

1. Create a project at [supabase.com](https://supabase.com).
2. Run the full database script from `supabase/schema.sql` in the **SQL Editor**.
3. Create a public storage bucket named `business-media`:
   ```sql
   insert into storage.buckets (id, name, public)
   values ('business-media', 'business-media', true)
   on conflict (id) do nothing;
   ```

---

## 6. Database Migrations & Schema

The schema creates isolated, business-partitioned tables:
- `businesses`, `google_accounts`, `google_locations`
- `reviews`, `review_replies` (statuses: `draft`, `approved`, `published`, `demo_published`)
- `media` (photos & videos)
- `competitors`, `ranking_keywords`, `ranking_snapshots`
- `profile_scores`, `website_generations`, `ai_generations`
- `whatsapp_connections`, `whatsapp_conversations`, `whatsapp_messages`, `broadcasts`, `broadcast_recipients`
- `services`, `bookings`, `booking_reminders`, `catalog_items`
- `audit_logs` (recording all operational & AI events)

---

## 7. OpenAI Setup & Services

Create an API key at [platform.openai.com](https://platform.openai.com/api-keys) and set:
```bash
OPENAI_API_KEY=sk-...
```

### AI Modules:
- `lib/ai/review-reply.ts`: Multi-tone review response generator.
- `lib/ai/image-assistant.ts`: Commercial image prompt builder & DALL-E 3 generator.
- `lib/ai/video-concept.ts`: 15-60s reel storyboard & hook generator.
- `lib/ai/competitor-analysis.ts`: Local competitor SWOT & action recommendation engine.
- `lib/ai/website-generator.ts`: Structured JSON website & SEO copywriter.
- `lib/ai/whatsapp-assistant.ts`: Grounded customer receptionist with zero hallucination constraints.

---

## 8. Google Business Profile Integration & Automation Layer

Google OAuth handles business profile management:
- **OAuth Scopes**: `openid`, `email`, `profile`, `https://www.googleapis.com/auth/business.manage`
- **GBP API**: Synchronizes reviews, publishes approved replies, and creates local posts via [`lib/google-business.ts`](file:///c:/Users/Ayush/Downloads/ai-local-business-main/lib/google-business.ts).
- **Graceful Fallback**: When GBP credentials or Google verification are pending, the application operates in transparent Demo Mode with realistic simulation.

### Google Business Profile Automation Engine

The **GBP Automation Layer** (`lib/services/automation-service.ts`) adds an automated execution pipeline on top of the existing GBP client, AI models, and audit logs:

```
[Trigger: Review / Schedule / Keyword]
             ↓
[Evaluate Conditions: Rating / Keyword / Unreplied]
             ↓
[AI Generation: generateReviewReply / generatePost]
             ↓
[Human Approval Gate (for <= 2★ reviews)]
  ├── If Approved / 5-Star: replyToReview / createLocalPost (Google Maps Feed)
  └── If Critical: Queued in Human Approval Dashboard (/automations)
             ↓
[Record Step Telemetry & Audit Log]
```

#### Automation Triggers:
* `positive_review` — Triggers when a 5★ or 4★ review is received.
* `negative_review` — Triggers on critical feedback (≤ 2★), automatically routing through the **Human Approval Gate**.
* `review_keyword` — Triggers when specific keywords (*e.g. "keratin", "bridal", "luxury", "wait time"*) are detected.
* `new_review` — Triggers on any incoming Google review.
* `recurring_post` — Recurring scheduled GBP post (*e.g., Weekly Friday at 10:00 AM*).
* `scheduled_post` — One-off scheduled marketing post.
* `profile_health` — Triggers when unanswered reviews exceed threshold or Profile Score dips.
* `manual` — Immediate on-demand execution via **Run Now**.

#### Automation Actions:
* `ai_reply_publish` — Generates AI response and publishes immediately to Google Business Profile.
* `ai_reply_draft` — Generates apologetic/high-care AI draft and queues in **Human Approval Queue**.
* `ai_post_publish` — Generates and publishes local GBP promotional posts with CTA (*BOOK, CALL, LEARN_MORE*).
* `whatsapp_review_request` — Dispatches 1-tap Google review link via WhatsApp directly to customer phone.
* `notify_admin` — Sends in-app and email alert to the business owner/manager.
* `audit_log` — Records forensic execution metadata and step durations.

#### API Endpoints:
* `GET /api/automations` — List business automations
* `POST /api/automations` — Create new automation rule
* `GET /api/automations/[id]` — Fetch automation details
* `PUT /api/automations/[id]` — Update automation rule
* `DELETE /api/automations/[id]` — Delete automation rule
* `POST /api/automations/[id]/toggle` — Toggle status (`active` ↔ `paused`)
* `POST /api/automations/[id]/run-now` — Execute automation on-demand with step tracking
* `GET /api/automations/runs` — Fetch execution run history and step logs
* `GET /api/automations/approvals` — List pending review drafts requiring human approval
* `POST /api/automations/approvals/[id]/publish` — Approve, edit, and publish response to Google
* `POST /api/automations/approvals/[id]/reject` — Dismiss or reject a drafted response
* `GET /api/automations/stats` — Aggregate execution KPIs and health metrics
* `POST /api/automations/cron` — Scheduled automation runner endpoint

---

## 9. Meta WhatsApp Business Cloud API Setup

1. Register a Meta Developer account at [developers.facebook.com](https://developers.facebook.com).
2. Create a Business App and select **WhatsApp Business**.
3. Retrieve:
   - `WHATSAPP_ACCESS_TOKEN` (System User Permanent Token)
   - `WHATSAPP_PHONE_NUMBER_ID`
   - `WHATSAPP_BUSINESS_ACCOUNT_ID`
4. Set Webhook URL to `https://your-domain.com/api/whatsapp/webhook` with your `WHATSAPP_VERIFY_TOKEN`.

### WhatsApp Automation Center

The existing `/automations` hub includes a WhatsApp Automations tab. It stores workflow definitions and up to 100 execution logs in the current browser's local storage, and Run Now calls the existing `/api/whatsapp/send-message` API (AI responses use the existing WhatsApp assistant). Only manual runs are supported: the webhook parses inbound messages without dispatching automation events, and the cron endpoint has no deployment scheduler configured. Browser-local data does not sync across browsers/devices and is lost if site storage is cleared. Demo-mode sends are recorded as failed, not delivered; a non-demo API response means Meta accepted the send request, not that the recipient received it.

The existing execution log schema also supports optional start/completion timestamps and partially completed runs. For an existing Supabase database, apply these additive changes in the SQL Editor if you use the existing Google automation run service (do not rerun the entire schema file against an initialized database):

```sql
alter table google_automation_runs
  add column if not exists started_at timestamptz,
  add column if not exists completed_at timestamptz;
alter table google_automation_runs
  drop constraint if exists google_automation_runs_status_check;
alter table google_automation_runs
  add constraint google_automation_runs_status_check
  check (status in ('success', 'failed', 'running', 'needs_approval', 'partially_completed'));
```

---

## 10. Environment Variables

Create `.env.local` based on `.env.example`:

```bash
DEMO_MODE=true
NEXTAUTH_URL=http://localhost:3000
AUTH_SECRET=your_auth_secret_here

# Google OAuth
AUTH_GOOGLE_ID=your_google_client_id
AUTH_GOOGLE_SECRET=your_google_client_secret

# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key

# OpenAI
OPENAI_API_KEY=sk-your_openai_key

# Meta WhatsApp
WHATSAPP_ACCESS_TOKEN=your_meta_token
WHATSAPP_PHONE_NUMBER_ID=your_phone_id
WHATSAPP_BUSINESS_ACCOUNT_ID=your_waba_id
WHATSAPP_VERIFY_TOKEN=your_verify_token
WHATSAPP_APP_SECRET=your_app_secret
```

---

## 11. Demo Mode Architecture

When `DEMO_MODE=true` or when external API keys are omitted:
- Realistic seed data for **ABC Salon** (London, UK) is loaded automatically.
- All simulated operations explicitly display a `Demo Mode` / `Simulated` badge.
- Simulated publishing never claims external API delivery.

---

## 12. Local Development

```bash
# Install dependencies
npm install

# Start local Next.js development server
npm run dev

# Open in browser
http://localhost:3000
```

---

## 13. Vercel Deployment

1. Push your repository to GitHub.
2. Import project into [Vercel](https://vercel.com).
3. Set the Environment Variables listed in `.env.example`.
4. Deploy.

---

## 14. API Limitations & Error Handling

- **Google Business Profile API**: Requires business location verification in Google Cloud.
- **Local Maps Ranking**: Google does not provide a universal rank number; rankings use the `RankingProvider` abstraction.
- **WhatsApp Messaging Window**: Outbound messages outside a 24-hour customer window must use approved Meta Utility or Marketing templates.
- **Error Formatting**: Client-facing error notifications always output friendly, actionable messages rather than raw stack traces.

---

## 15. Security Architecture

- **No Exposed Secrets**: `OPENAI_API_KEY`, `WHATSAPP_ACCESS_TOKEN`, `SUPABASE_SERVICE_ROLE_KEY`, and `GOOGLE_CLIENT_SECRET` are strictly server-side.
- **Audit Trails**: Critical operations (reply approvals, broadcasts, booking confirmations) are recorded in the `audit_logs` table.
- **HMAC Signature Verification**: Inbound WhatsApp webhooks validate Meta's `X-Hub-Signature-256`.

---

## 16. WhatsApp Policy & Anti-Spam Guidelines

- Broadcasts are strictly segmented and require prior customer consent.
- Unrestricted cold messaging or spam scraping is strictly prevented.
- Standard utility templates are used for booking confirmations and reminders.

---

## 17. Production Readiness Checklist

- [x] Secure server-side AI architecture
- [x] Multi-tone review generation with explicit user approvals
- [x] Dual-tab media studio with upload validation
- [x] Head-to-head competitor benchmarking & SWOT analysis
- [x] Local ranking tracker with historical snapshots
- [x] Profile scoring engine (0-100) with direct action CTAs
- [x] Multi-viewport AI website generator (Desktop, Tablet, Mobile) with SEO
- [x] Meta WhatsApp Cloud API client, webhooks, and 24/7 AI Concierge
- [x] Booking automation, template confirmations, and catalog sync
- [x] Audit logging on all critical AI & messaging actions

---

## 18. Future Roadmap & Improvements

1. **Direct POS Integration**: Sync bookings with Square, Toast, or Fresha.
2. **Automated Cron Reminders**: Integrate Upstash QStash or Inngest for background 24h/2h reminder dispatch.
3. **Multi-Location Hierarchy**: Support franchise chains with centralized brand controls.
4. **Live Rank Tracking API**: Plug in BrightLocal or DataForSEO via `RealRankingProvider`.

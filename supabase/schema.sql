-- ============================================
-- AI Local Business — Supabase PostgreSQL Schema
-- ============================================
-- Run this in your Supabase SQL Editor:
-- https://supabase.com/dashboard/project/_/sql/new
-- ============================================

-- Enable necessary extensions
create extension if not exists "uuid-ossp";

-- ============================================
-- 1. BUSINESSES
-- ============================================
create table if not exists businesses (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete cascade not null,
  name text not null,
  category text not null default 'Business',
  location text not null default '',
  address text not null default '',
  phone text,
  website text,
  email text,
  description text,
  google_location_id text,
  google_account_id text,
  rating numeric(3,2) default 0,
  review_count integer default 0,
  photo_count integer default 0,
  is_demo boolean default false,
  created_at timestamptz default now()
);

-- ============================================
-- 2. GOOGLE ACCOUNTS
-- ============================================
create table if not exists google_accounts (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete cascade not null,
  account_id text not null,
  account_name text not null,
  access_token text not null,
  refresh_token text,
  expires_at timestamptz,
  scope text not null default '',
  created_at timestamptz default now()
);

-- ============================================
-- 3. GOOGLE LOCATIONS
-- ============================================
create table if not exists google_locations (
  id uuid primary key default uuid_generate_v4(),
  business_id uuid references businesses(id) on delete cascade not null,
  location_id text not null,
  location_name text not null,
  address text not null default '',
  primary_category text not null default '',
  rating numeric(3,2),
  review_count integer,
  is_connected boolean default false,
  created_at timestamptz default now()
);

-- ============================================
-- 4. REVIEWS
-- ============================================
create table if not exists reviews (
  id uuid primary key default uuid_generate_v4(),
  business_id uuid references businesses(id) on delete cascade not null,
  google_review_id text unique,
  reviewer_name text not null,
  reviewer_photo text,
  rating integer not null check (rating between 1 and 5),
  comment text not null default '',
  published_at timestamptz not null default now(),
  reply_text text,
  reply_published_at timestamptz,
  is_replied boolean default false,
  is_demo boolean default false,
  created_at timestamptz default now()
);

-- ============================================
-- 5. REVIEW REPLIES
-- ============================================
create table if not exists review_replies (
  id uuid primary key default uuid_generate_v4(),
  review_id uuid references reviews(id) on delete cascade not null,
  business_id uuid references businesses(id) on delete cascade not null,
  ai_generated_text text not null,
  final_text text not null,
  tone text not null default 'professional',
  language text not null default 'English',
  status text not null default 'draft' check (status in ('draft', 'approved', 'published', 'failed', 'demo_published')),
  published_at timestamptz,
  demo_mode boolean default false,
  created_at timestamptz default now()
);

-- ============================================
-- 6. POSTS
-- ============================================
create table if not exists posts (
  id uuid primary key default uuid_generate_v4(),
  business_id uuid references businesses(id) on delete cascade not null,
  google_post_id text,
  type text not null default 'UPDATE' check (type in ('UPDATE', 'OFFER', 'EVENT')),
  title text not null,
  body text not null,
  cta_type text check (cta_type in ('BOOK', 'CALL', 'LEARN_MORE', 'ORDER', 'SHOP', 'SIGN_UP')),
  cta_url text,
  image_url text,
  status text not null default 'draft' check (status in ('draft', 'published', 'demo_published')),
  published_at timestamptz,
  is_demo boolean default false,
  created_at timestamptz default now()
);

-- ============================================
-- 7. MEDIA (Photos & Videos)
-- ============================================
create table if not exists media (
  id uuid primary key default uuid_generate_v4(),
  business_id uuid references businesses(id) on delete cascade not null,
  type text not null default 'PHOTO' check (type in ('PHOTO', 'VIDEO')),
  file_name text not null,
  file_url text not null,
  mime_type text not null,
  file_size bigint not null default 0,
  status text not null default 'uploaded' check (status in ('uploading', 'uploaded', 'demo_published', 'published')),
  google_media_id text,
  is_demo boolean default false,
  created_at timestamptz default now()
);

-- ============================================
-- 8. COMPETITORS
-- ============================================
create table if not exists competitors (
  id uuid primary key default uuid_generate_v4(),
  business_id uuid references businesses(id) on delete cascade not null,
  name text not null,
  location text not null default '',
  website text,
  google_profile_url text,
  rating numeric(3,2),
  review_count integer,
  photo_count integer,
  activity_score text check (activity_score in ('high', 'medium', 'low')),
  data_source text not null default 'manual',
  is_demo boolean default false,
  created_at timestamptz default now()
);

-- ============================================
-- 9. LOCAL RANKING TRACKING
-- ============================================
create table if not exists ranking_keywords (
  id uuid primary key default uuid_generate_v4(),
  business_id uuid references businesses(id) on delete cascade not null,
  keyword text not null,
  location text not null default '',
  current_position integer,
  previous_position integer,
  is_demo boolean default false,
  created_at timestamptz default now()
);

create table if not exists ranking_snapshots (
  id uuid primary key default uuid_generate_v4(),
  keyword_id uuid references ranking_keywords(id) on delete cascade not null,
  position integer not null,
  source text not null default 'demo',
  is_demo boolean default false,
  recorded_at timestamptz default now()
);

-- ============================================
-- 10. PROFILE SCORES
-- ============================================
create table if not exists profile_scores (
  id uuid primary key default uuid_generate_v4(),
  business_id uuid references businesses(id) on delete cascade not null,
  total integer not null,
  max_total integer not null default 100,
  breakdown jsonb not null,
  ai_analysis text not null default '',
  calculated_at timestamptz default now()
);

-- ============================================
-- 11. WEBSITE GENERATIONS
-- ============================================
create table if not exists website_generations (
  id uuid primary key default uuid_generate_v4(),
  business_id uuid references businesses(id) on delete cascade not null,
  content_json jsonb not null,
  theme_json jsonb,
  status text not null default 'draft' check (status in ('draft', 'published', 'demo_published')),
  is_demo boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ============================================
-- 12. AI GENERATIONS (Audit Log & History)
-- ============================================
create table if not exists ai_generations (
  id uuid primary key default uuid_generate_v4(),
  business_id uuid references businesses(id) on delete cascade not null,
  type text not null check (type in ('review_reply', 'post', 'website', 'insight', 'image', 'video_concept', 'whatsapp_bot')),
  prompt text not null,
  response text not null,
  model text not null,
  tokens integer,
  created_at timestamptz default now()
);

-- ============================================
-- 13. WHATSAPP SUITE
-- ============================================
create table if not exists whatsapp_connections (
  id uuid primary key default uuid_generate_v4(),
  business_id uuid references businesses(id) on delete cascade not null,
  phone_number_id text not null,
  waba_id text not null,
  display_phone_number text not null,
  verified_name text,
  status text not null default 'connected' check (status in ('connected', 'disconnected', 'pending')),
  is_demo boolean default false,
  created_at timestamptz default now()
);

create table if not exists whatsapp_contacts (
  id uuid primary key default uuid_generate_v4(),
  business_id uuid references businesses(id) on delete cascade not null,
  name text not null,
  phone text not null,
  email text,
  tags text[] default '{}',
  is_demo boolean default false,
  created_at timestamptz default now()
);

create table if not exists whatsapp_conversations (
  id uuid primary key default uuid_generate_v4(),
  business_id uuid references businesses(id) on delete cascade not null,
  contact_id uuid references whatsapp_contacts(id) on delete set null,
  customer_name text not null,
  customer_phone text not null,
  status text not null default 'open' check (status in ('open', 'resolved', 'closed')),
  last_message text,
  last_message_at timestamptz default now(),
  unread_count integer default 0,
  is_demo boolean default false,
  created_at timestamptz default now()
);

create table if not exists whatsapp_messages (
  id uuid primary key default uuid_generate_v4(),
  conversation_id uuid references whatsapp_conversations(id) on delete cascade not null,
  business_id uuid references businesses(id) on delete cascade not null,
  sender_type text not null check (sender_type in ('customer', 'business', 'ai_bot')),
  message_type text not null default 'text' check (message_type in ('text', 'template', 'image', 'document', 'interactive')),
  content text not null,
  status text not null default 'sent' check (status in ('sent', 'delivered', 'read', 'failed')),
  whatsapp_message_id text,
  is_demo boolean default false,
  created_at timestamptz default now()
);

create table if not exists whatsapp_templates (
  id uuid primary key default uuid_generate_v4(),
  business_id uuid references businesses(id) on delete cascade not null,
  template_name text not null,
  category text not null default 'UTILITY',
  language text not null default 'en_US',
  body_content text not null,
  header_content text,
  footer_content text,
  buttons_json jsonb,
  status text not null default 'APPROVED',
  is_demo boolean default false,
  created_at timestamptz default now()
);

-- ============================================
-- 14. BROADCASTS
-- ============================================
create table if not exists broadcasts (
  id uuid primary key default uuid_generate_v4(),
  business_id uuid references businesses(id) on delete cascade not null,
  campaign_name text not null,
  message text not null,
  target_audience text not null default 'All Customers',
  status text not null default 'draft' check (status in ('draft', 'scheduled', 'sending', 'completed', 'failed', 'demo')),
  recipient_count integer default 0,
  delivered_count integer default 0,
  read_count integer default 0,
  scheduled_at timestamptz,
  sent_at timestamptz,
  is_demo boolean default false,
  created_at timestamptz default now()
);

create table if not exists broadcast_recipients (
  id uuid primary key default uuid_generate_v4(),
  broadcast_id uuid references broadcasts(id) on delete cascade not null,
  contact_id uuid references whatsapp_contacts(id) on delete cascade not null,
  status text not null default 'pending' check (status in ('pending', 'sent', 'delivered', 'read', 'failed')),
  error_message text,
  sent_at timestamptz,
  created_at timestamptz default now()
);

-- ============================================
-- 15. SERVICES, BOOKINGS & REMINDERS
-- ============================================
create table if not exists services (
  id uuid primary key default uuid_generate_v4(),
  business_id uuid references businesses(id) on delete cascade not null,
  name text not null,
  description text,
  price numeric(10,2) not null,
  currency text not null default 'GBP',
  duration_minutes integer not null default 60,
  category text not null default 'General',
  available boolean default true,
  created_at timestamptz default now()
);

create table if not exists bookings (
  id uuid primary key default uuid_generate_v4(),
  business_id uuid references businesses(id) on delete cascade not null,
  service_id uuid references services(id) on delete set null,
  customer_name text not null,
  customer_phone text not null,
  booking_date date not null,
  booking_time text not null,
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'cancelled', 'completed')),
  source text not null default 'whatsapp_ai' check (source in ('whatsapp_ai', 'manual', 'website')),
  confirmation_sent boolean default false,
  is_demo boolean default false,
  created_at timestamptz default now()
);

create table if not exists booking_reminders (
  id uuid primary key default uuid_generate_v4(),
  booking_id uuid references bookings(id) on delete cascade not null,
  business_id uuid references businesses(id) on delete cascade not null,
  reminder_type text not null check (reminder_type in ('24h_before', '2h_before', 'followup')),
  scheduled_for timestamptz not null,
  status text not null default 'pending' check (status in ('pending', 'sent', 'failed', 'demo_sent')),
  sent_at timestamptz,
  created_at timestamptz default now()
);

-- ============================================
-- 16. WHATSAPP CATALOG
-- ============================================
create table if not exists catalog_items (
  id uuid primary key default uuid_generate_v4(),
  business_id uuid references businesses(id) on delete cascade not null,
  name text not null,
  description text,
  price numeric(10,2) not null,
  currency text not null default 'GBP',
  image_url text,
  category text not null default 'General',
  available boolean default true,
  whatsapp_product_id text,
  is_synced boolean default false,
  synced_at timestamptz,
  is_demo boolean default false,
  created_at timestamptz default now()
);

-- ============================================
-- 17. AUDIT LOGS
-- ============================================
create table if not exists audit_logs (
  id uuid primary key default uuid_generate_v4(),
  business_id uuid references businesses(id) on delete cascade not null,
  user_id uuid references auth.users(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id text,
  metadata jsonb default '{}'::jsonb,
  created_at timestamptz default now()
);

-- ============================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================
alter table businesses enable row level security;
alter table google_accounts enable row level security;
alter table google_locations enable row level security;
alter table reviews enable row level security;
alter table review_replies enable row level security;
alter table posts enable row level security;
alter table media enable row level security;
alter table competitors enable row level security;
alter table ranking_keywords enable row level security;
alter table ranking_snapshots enable row level security;
alter table profile_scores enable row level security;
alter table website_generations enable row level security;
alter table ai_generations enable row level security;
alter table whatsapp_connections enable row level security;
alter table whatsapp_contacts enable row level security;
alter table whatsapp_conversations enable row level security;
alter table whatsapp_messages enable row level security;
alter table whatsapp_templates enable row level security;
alter table broadcasts enable row level security;
alter table broadcast_recipients enable row level security;
alter table services enable row level security;
alter table bookings enable row level security;
alter table booking_reminders enable row level security;
alter table catalog_items enable row level security;
alter table audit_logs enable row level security;

-- Policies for businesses
create policy "users can manage their own businesses"
  on businesses for all
  using (auth.uid() = user_id);

-- Policies for business-linked child tables
create policy "users can manage their own reviews"
  on reviews for all
  using (exists (select 1 from businesses b where b.id = reviews.business_id and b.user_id = auth.uid()));

create policy "users can manage their own review_replies"
  on review_replies for all
  using (exists (select 1 from businesses b where b.id = review_replies.business_id and b.user_id = auth.uid()));

create policy "users can manage their own posts"
  on posts for all
  using (exists (select 1 from businesses b where b.id = posts.business_id and b.user_id = auth.uid()));

create policy "users can manage their own media"
  on media for all
  using (exists (select 1 from businesses b where b.id = media.business_id and b.user_id = auth.uid()));

create policy "users can manage their own competitors"
  on competitors for all
  using (exists (select 1 from businesses b where b.id = competitors.business_id and b.user_id = auth.uid()));

create policy "users can manage their own ranking_keywords"
  on ranking_keywords for all
  using (exists (select 1 from businesses b where b.id = ranking_keywords.business_id and b.user_id = auth.uid()));

create policy "users can manage their own profile_scores"
  on profile_scores for all
  using (exists (select 1 from businesses b where b.id = profile_scores.business_id and b.user_id = auth.uid()));

create policy "users can manage their own website_generations"
  on website_generations for all
  using (exists (select 1 from businesses b where b.id = website_generations.business_id and b.user_id = auth.uid()));

create policy "users can manage their own ai_generations"
  on ai_generations for all
  using (exists (select 1 from businesses b where b.id = ai_generations.business_id and b.user_id = auth.uid()));

create policy "users can manage their own whatsapp_connections"
  on whatsapp_connections for all
  using (exists (select 1 from businesses b where b.id = whatsapp_connections.business_id and b.user_id = auth.uid()));

create policy "users can manage their own whatsapp_conversations"
  on whatsapp_conversations for all
  using (exists (select 1 from businesses b where b.id = whatsapp_conversations.business_id and b.user_id = auth.uid()));

create policy "users can manage their own whatsapp_messages"
  on whatsapp_messages for all
  using (exists (select 1 from businesses b where b.id = whatsapp_messages.business_id and b.user_id = auth.uid()));

create policy "users can manage their own broadcasts"
  on broadcasts for all
  using (exists (select 1 from businesses b where b.id = broadcasts.business_id and b.user_id = auth.uid()));

create policy "users can manage their own services"
  on services for all
  using (exists (select 1 from businesses b where b.id = services.business_id and b.user_id = auth.uid()));

create policy "users can manage their own bookings"
  on bookings for all
  using (exists (select 1 from businesses b where b.id = bookings.business_id and b.user_id = auth.uid()));

create policy "users can manage their own catalog_items"
  on catalog_items for all
  using (exists (select 1 from businesses b where b.id = catalog_items.business_id and b.user_id = auth.uid()));

create policy "users can manage their own audit_logs"
  on audit_logs for all
  using (exists (select 1 from businesses b where b.id = audit_logs.business_id and b.user_id = auth.uid()));

-- ============================================
-- 18. GOOGLE AUTOMATIONS
-- ============================================
create table if not exists google_automations (
  id uuid primary key default uuid_generate_v4(),
  business_id uuid references businesses(id) on delete cascade not null,
  name text not null,
  description text,
  trigger_type text not null check (trigger_type in ('new_review', 'negative_review', 'positive_review', 'review_rating_below', 'review_keyword', 'scheduled_post', 'recurring_post', 'profile_health', 'manual')),
  conditions jsonb default '{}'::jsonb,
  actions jsonb not null default '[]'::jsonb,
  status text not null default 'active' check (status in ('active', 'paused', 'draft', 'failed')),
  last_run_at timestamptz,
  last_run_status text check (last_run_status in ('success', 'failed', 'running', 'needs_approval')),
  next_run_at timestamptz,
  run_count integer default 0,
  is_demo boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ============================================
-- 19. GOOGLE AUTOMATION RUNS
-- ============================================
create table if not exists google_automation_runs (
  id uuid primary key default uuid_generate_v4(),
  automation_id uuid references google_automations(id) on delete cascade not null,
  business_id uuid references businesses(id) on delete cascade not null,
  trigger text not null,
  status text not null check (status in ('success', 'failed', 'running', 'needs_approval', 'partially_completed')),
  step_logs jsonb default '[]'::jsonb,
  duration_ms integer default 0,
  error_message text,
  is_demo boolean default false,
  created_at timestamptz default now()
);

alter table google_automation_runs
  add column if not exists started_at timestamptz,
  add column if not exists completed_at timestamptz;

alter table google_automation_runs
  drop constraint if exists google_automation_runs_status_check;

alter table google_automation_runs
  add constraint google_automation_runs_status_check
  check (status in ('success', 'failed', 'running', 'needs_approval', 'partially_completed'));

-- ============================================
-- 20. GOOGLE AUTOMATION APPROVALS
-- ============================================
create table if not exists google_automation_approvals (
  id uuid primary key default uuid_generate_v4(),
  automation_id uuid references google_automations(id) on delete set null,
  business_id uuid references businesses(id) on delete cascade not null,
  review_id text not null,
  google_review_id text,
  reviewer_name text not null,
  review_rating integer not null check (review_rating between 1 and 5),
  review_comment text default '',
  suggested_reply text not null,
  tone text not null default 'apologetic',
  language text not null default 'English',
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  published_at timestamptz,
  resolved_at timestamptz,
  is_demo boolean default false,
  created_at timestamptz default now()
);

alter table google_automations enable row level security;
alter table google_automation_runs enable row level security;
alter table google_automation_approvals enable row level security;

create policy "users can manage their own google_automations"
  on google_automations for all
  using (exists (select 1 from businesses b where b.id = google_automations.business_id and b.user_id = auth.uid()));

create policy "users can manage their own google_automation_runs"
  on google_automation_runs for all
  using (exists (select 1 from businesses b where b.id = google_automation_runs.business_id and b.user_id = auth.uid()));

create policy "users can manage their own google_automation_approvals"
  on google_automation_approvals for all
  using (exists (select 1 from businesses b where b.id = google_automation_approvals.business_id and b.user_id = auth.uid()));


-- ============================================
-- SUPABASE STORAGE BUCKET
-- ============================================
insert into storage.buckets (id, name, public)
values ('business-media', 'business-media', true)
on conflict (id) do nothing;

create policy "Authenticated users can upload media"
  on storage.objects for insert
  with check (bucket_id = 'business-media' and auth.role() = 'authenticated');

create policy "Public can view media"
  on storage.objects for select
  using (bucket_id = 'business-media');

// ============================================
// AI Local Business — Master TypeScript Types
// ============================================

export type DemoMode = boolean;

// ---- User & Auth ----

export interface AppUser {
  id: string;
  email: string;
  name: string | null;
  image: string | null;
  createdAt: string;
}

// ---- Business ----

export interface GBPOperatingHours {
  openDay?: string;
  openTime?: string;
  closeTime?: string;
  isClosed?: boolean;
}

export interface GBPServiceItem {
  serviceId?: string;
  displayName: string;
  description?: string;
  price?: string;
}

export interface GBPAttributeItem {
  attributeId: string;
  displayName?: string;
  value: string | boolean | string[];
}

export interface GBPPerformanceData {
  status: "available" | "unavailable" | "error";
  errorReason?: string;
  timeSeries?: Array<{ date: string; views: number; actions: number }>;
  totalViews?: number | null;
  desktopSearchImpressions?: number | null;
  mobileSearchImpressions?: number | null;
  desktopMapsImpressions?: number | null;
  mobileMapsImpressions?: number | null;
  websiteClicks?: number | null;
  callClicks?: number | null;
  directionRequests?: number | null;
  conversations?: number | null;
  bookings?: number | null;
}

export interface Business {
  id: string;
  userId: string;
  name: string;
  category: string;
  location: string;
  address: string;
  phone: string | null;
  website: string | null;
  email: string | null;
  description: string | null;
  googleLocationId: string | null;
  googleAccountId: string | null;
  googlePlaceId?: string | null;
  placeId?: string | null;
  reviewLink?: string | null;
  slug?: string;
  quickTags?: string[];
  autoReplyMode?: "manual" | "approve" | "auto";
  waPhoneNumberId?: string | null;
  waWabaId?: string | null;
  encryptedWaToken?: string | null;
  googleReviewCountBefore?: number;
  googleReviewCountAfter?: number;
  rating: number;
  reviewCount: number;
  photoCount: number;
  customerInteractions?: number;
  isDemo: boolean;
  createdAt: string;
  regularHours?: GBPOperatingHours[] | any;
  specialHours?: any;
  verificationState?: string;
  verificationDetails?: {
    hasVoiceOfMerchant?: boolean;
    hasBusinessAuthority?: boolean;
    verifyActionRequired?: boolean;
    reason?: string;
  };
  services?: GBPServiceItem[];
  attributes?: GBPAttributeItem[];
  performance?: GBPPerformanceData | null;
  metadata?: {
    mapsUri?: string | null;
    newReviewUri?: string | null;
    placeId?: string | null;
    hasPendingEdits?: boolean;
    canDelete?: boolean;
    hasVoiceOfMerchant?: boolean;
  };
  labels?: string[];
}

export type ReviewRequestSource = "qr" | "whatsapp" | "sms" | "link";
export type ReviewRequestStatus = "opened" | "copied" | "google_clicked" | "private_feedback" | "posted_on_google";

export interface ReviewRequest {
  id: string;
  businessId: string;
  customerName?: string | null;
  phone?: string | null;
  rating?: number | null;
  text?: string | null;
  source: ReviewRequestSource | string;
  status: ReviewRequestStatus | string;
  googleReviewId?: string | null;
  isMatched?: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface ReviewFunnelStats {
  linksSent: number;
  pageOpens: number;
  reviewsWritten: number;
  googleClicks: number;
  privateFeedbackCount: number;
  reviewCountBefore: number;
  reviewCountAfter: number;
}

// ---- Google Account / Location ----

export interface GoogleAccount {
  id: string;
  userId: string;
  accountId: string;
  accountName: string;
  accessToken: string;
  refreshToken: string | null;
  expiresAt: string | null;
  scope: string;
  createdAt: string;
}

export interface GoogleLocation {
  id: string;
  businessId: string;
  locationId: string;
  locationName: string;
  address: string;
  primaryCategory: string;
  rating: number | null;
  reviewCount: number | null;
  isConnected: boolean;
  createdAt: string;
}

// ---- Reviews & AI Replies ----

export type StarRating = 1 | 2 | 3 | 4 | 5;
export type ReviewTone = "professional" | "friendly" | "warm" | "premium" | "short" | "apologetic";
export type ReplyStatus = "draft" | "approved" | "published" | "failed" | "demo_published";

export interface Review {
  id: string;
  businessId: string;
  googleReviewId: string | null;
  reviewerName: string;
  reviewerPhoto: string | null;
  rating: StarRating;
  comment: string;
  publishedAt: string;
  replyText: string | null;
  replyPublishedAt: string | null;
  isReplied: boolean;
  isDemo: boolean;
}

export interface ReviewReply {
  id: string;
  reviewId: string;
  businessId: string;
  aiGeneratedText: string;
  finalText: string;
  tone: ReviewTone;
  language: string;
  status: ReplyStatus;
  publishedAt: string | null;
  demoMode: boolean;
  createdAt: string;
}

// ---- Posts ----

export type PostType = "UPDATE" | "OFFER" | "EVENT";
export type PostTone = "professional" | "friendly" | "premium" | "promotional";
export type PostStatus = "draft" | "published" | "demo_published" | "scheduled";
export type PostCTA =
  | "BOOK"
  | "CALL"
  | "LEARN_MORE"
  | "ORDER"
  | "SHOP"
  | "SIGN_UP";

export interface Post {
  id: string;
  businessId: string;
  googlePostId: string | null;
  type: PostType;
  title: string;
  body: string;
  ctaType: PostCTA | null;
  ctaUrl: string | null;
  imageUrl: string | null;
  status: PostStatus;
  publishedAt: string | null;
  scheduledFor?: string | null;
  isDemo: boolean;
  createdAt: string;
}

// ---- Media (Photos & Videos) ----

export type MediaType = "PHOTO" | "VIDEO";
export type MediaStatus = "uploading" | "uploaded" | "demo_published" | "published";

export interface MediaItem {
  id: string;
  businessId: string;
  fileName: string;
  fileUrl: string;
  mediaType: MediaType;
  mimeType: string;
  sizeBytes: number;
  status: MediaStatus;
  googleMediaId?: string | null;
  isDemo: boolean;
  createdAt: string;
}

export interface VideoConcept {
  id: string;
  title: string;
  hook: string;
  scenes: Array<{
    sceneNumber: number;
    visual: string;
    narration: string;
  }>;
  callToAction: string;
  caption: string;
}

// ---- Competitors ----

export interface Competitor {
  id: string;
  businessId: string;
  name: string;
  location: string;
  website: string | null;
  gbpUrl?: string | null;
  rating: number | null;
  reviewCount: number | null;
  photoCount: number | null;
  activityLevel?: "high" | "medium" | "low" | null;
  dataSource?: string;
  isDemo?: boolean;
  createdAt: string;
}

export interface CompetitorAnalysisResult {
  summary: string;
  strengths: string[];
  weaknesses: string[];
  recommendedActions: Array<{
    id: string;
    priority: "high" | "medium" | "low";
    title: string;
    description: string;
    actionHref?: string;
  }>;
}

// ---- Rankings ----

export interface RankingKeyword {
  id: string;
  businessId: string;
  keyword: string;
  location?: string;
  currentPosition: number | null;
  previousPosition: number | null;
  isDemo: boolean;
  createdAt: string;
}

export interface RankingSnapshot {
  id: string;
  keywordId: string;
  position: number;
  snapshotDate: string;
  source?: string;
  isDemo: boolean;
}

// ---- Profile Score ----

export interface ProfileScoreBreakdown {
  reviews: { score: number; max: number };
  reviewResponses: { score: number; max: number };
  photos: { score: number; max: number };
  businessInfo: { score: number; max: number };
  services: { score: number; max: number };
  posts: { score: number; max: number };
  activity: { score: number; max: number };
}

export interface ProfileScore {
  id: string;
  businessId: string;
  total: number;
  maxTotal: number;
  breakdown: ProfileScoreBreakdown;
  aiAnalysis: string;
  calculatedAt: string;
}

// ---- Website Generation ----

export interface WebsiteGenerationInput {
  businessName: string;
  category: string;
  location: string;
  description: string;
  services: string[];
  phone: string;
  email: string;
  website?: string;
  brandColor?: string;
  logo?: string;
  rating?: number;
  reviewCount?: number;
}

export interface WebsiteSection {
  hero: {
    headline: string;
    subheadline: string;
    ctaPrimary: string;
    ctaSecondary: string;
  };
  about: {
    title: string;
    body: string;
    highlights?: string[];
  };
  services: Array<{
    name: string;
    description: string;
    icon: string;
    price?: string;
  }>;
  reviews?: Array<{
    author: string;
    rating: number;
    comment: string;
  }>;
  gallery?: Array<{
    url: string;
    caption: string;
  }>;
  faq: Array<{
    question: string;
    answer: string;
  }>;
  contact?: {
    address: string;
    phone: string;
    email: string;
    hours: string;
  };
  seo: {
    title: string;
    description: string;
    primaryKeyword?: string;
    secondaryKeywords?: string[];
    ogTitle?: string;
    ogDescription?: string;
  };
}

export interface WebsiteGeneration {
  id: string;
  businessId: string;
  input: WebsiteGenerationInput;
  content: WebsiteSection;
  themeJson?: Record<string, unknown>;
  status: "draft" | "published" | "demo_published";
  isDemo: boolean;
  createdAt: string;
  updatedAt?: string;
}

// ---- AI Generations (Audit History) ----

export type AIGenerationType =
  | "review_reply"
  | "post"
  | "website"
  | "insight"
  | "image"
  | "video_concept"
  | "whatsapp_bot";

export interface AIGeneration {
  id: string;
  businessId: string;
  type: AIGenerationType;
  prompt: string;
  response: string;
  model: string;
  tokens: number | null;
  createdAt: string;
}

// ---- WhatsApp Suite ----

export interface WhatsAppAccount {
  id: string;
  businessId: string;
  phoneNumber: string;
  displayName: string;
  wabaId: string;
  phoneNumberId: string;
  status: "connected" | "disconnected" | "pending";
  isDemo: boolean;
  webhookActive: boolean;
  autoAiBotEnabled: boolean;
}

export interface WhatsAppMessage {
  id: string;
  conversationId: string;
  sender: "customer" | "business" | "ai_bot";
  text: string;
  timestamp: string;
  status: "sent" | "delivered" | "read" | "failed";
  isDemo: boolean;
}

export interface WhatsAppConversation {
  id: string;
  customerName: string;
  customerPhone: string;
  avatar?: string;
  lastMessage: string;
  lastMessageTime?: string;
  lastMessageTimestamp?: string;
  unreadCount: number;
  tags?: string[];
  status?: string;
  isAiEnabled?: boolean;
}

export interface WhatsAppServiceItem {
  id: string;
  name: string;
  duration: string;
  price: string;
  description: string;
  available: boolean;
}

export interface WhatsAppAppointment {
  id: string;
  customerName: string;
  customerPhone: string;
  service: string;
  serviceId?: string;
  date: string;
  time: string;
  status: "confirmed" | "pending" | "completed" | "cancelled";
  confirmationSent: boolean;
  reminderSent: boolean;
  source: "whatsapp_ai" | "manual" | "website";
  createdAt: string;
}

export interface WhatsAppBroadcast {
  id: string;
  title: string;
  templateName: string;
  message: string;
  targetAudience: string;
  recipientCount: number;
  deliveredCount: number;
  readCount: number;
  status: "draft" | "scheduled" | "sent" | "failed" | "demo";
  sentAt: string | null;
  createdAt: string;
}

export interface WhatsAppCatalogItem {
  id: string;
  businessId?: string;
  title: string;
  description: string;
  price: string;
  currency: string;
  category: string;
  imageUrl: string;
  available?: boolean;
  isSynced: boolean;
  syncedAt: string | null;
}

// ---- Audit Logs ----

export interface AuditLog {
  id: string;
  businessId: string;
  userId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  metadata?: Record<string, unknown>;
  createdAt: string;
}

// ---- API Responses ----

export interface ApiResponse<T> {
  data: T | null;
  error: string | null;
  isDemo: boolean;
  message?: string;
}

// ---- Dashboard KPIs ----

export interface DashboardKPIs {
  rating: number;
  totalReviews: number;
  unansweredReviews: number;
  profileScore: number;
}

export interface AIRecommendation {
  id: string;
  message: string;
  actionLabel: string;
  actionHref: string;
  priority: "high" | "medium" | "low";
}

// ============================================
// ---- Google Business Profile Automations ----
// ============================================

export type AutomationTriggerType =
  | "new_review"
  | "negative_review"
  | "positive_review"
  | "review_rating_below"
  | "review_keyword"
  | "scheduled_post"
  | "recurring_post"
  | "profile_health"
  | "manual";

export type AutomationStatus = "active" | "paused" | "draft" | "failed";

export type AutomationActionType =
  | "ai_reply_publish"
  | "ai_reply_draft"
  | "ai_post_publish"
  | "whatsapp_review_request"
  | "notify_admin"
  | "audit_log";

export interface AutomationConditions {
  minRating?: number;
  maxRating?: number;
  keywords?: string[];
  excludeKeywords?: string[];
  onlyUnreplied?: boolean;
  locationId?: string;
  scheduleDayOfWeek?: number; // 0-6 (Sun-Sat)
  scheduleTime?: string; // HH:mm
}

export interface AutomationActionConfig {
  type: AutomationActionType;
  tone?: ReviewTone;
  language?: string;
  postType?: PostType;
  postTopic?: string;
  postCta?: PostCTA;
  postCtaUrl?: string;
  whatsappTemplate?: string;
  recipientPhone?: string;
  notifyEmail?: string;
  requireApproval?: boolean;
}

export interface GoogleAutomation {
  id: string;
  businessId: string;
  name: string;
  description: string | null;
  triggerType: AutomationTriggerType;
  conditions: AutomationConditions;
  actions: AutomationActionConfig[];
  status: AutomationStatus;
  lastRunAt: string | null;
  lastRunStatus: "success" | "failed" | "running" | "needs_approval" | "partially_completed" | null;
  nextRunAt: string | null;
  runCount: number;
  isDemo: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface AutomationStepLog {
  stepNumber: number;
  name: string;
  actionType: string;
  status: "success" | "failed" | "skipped" | "pending_approval";
  input?: Record<string, unknown>;
  output?: Record<string, unknown>;
  error?: string;
  durationMs: number;
  executedAt: string;
}

export interface AutomationRun {
  id: string;
  automationId: string;
  automationName: string;
  businessId: string;
  trigger: string;
  status: "success" | "failed" | "running" | "needs_approval" | "partially_completed";
  stepLogs: AutomationStepLog[];
  durationMs: number;
  errorMessage?: string | null;
  isDemo: boolean;
  startedAt?: string;
  completedAt?: string;
  createdAt: string;
}

export interface AutomationApproval {
  id: string;
  automationId?: string | null;
  automationName?: string;
  businessId: string;
  reviewId: string;
  googleReviewId?: string | null;
  reviewerName: string;
  reviewRating: StarRating;
  reviewComment: string;
  suggestedReply: string;
  tone: ReviewTone;
  language: string;
  status: "pending" | "approved" | "rejected";
  publishedAt?: string | null;
  resolvedAt?: string | null;
  isDemo: boolean;
  createdAt: string;
}

export interface AutomationStats {
  totalAutomations: number;
  activeAutomations: number;
  totalRuns: number;
  successfulRuns: number;
  failedRuns: number;
  reviewsProcessed: number;
  aiRepliesGenerated: number;
  postsPublished: number;
  pendingApprovals: number;
}

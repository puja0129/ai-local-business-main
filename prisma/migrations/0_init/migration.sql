-- PostgreSQL Migration for AI Local Business Platform
-- All 22 Foundation Models + Auth & Automation Tables

CREATE TABLE IF NOT EXISTS "User" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT,
    "email" TEXT UNIQUE,
    "emailVerified" TIMESTAMP(3),
    "image" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "Account" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
    "type" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "providerAccountId" TEXT NOT NULL,
    "refresh_token" TEXT,
    "access_token" TEXT,
    "expires_at" INTEGER,
    "token_type" TEXT,
    "scope" TEXT,
    "id_token" TEXT,
    "session_state" TEXT,
    CONSTRAINT "Account_provider_providerAccountId_key" UNIQUE ("provider", "providerAccountId")
);

CREATE TABLE IF NOT EXISTS "Session" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sessionToken" TEXT NOT NULL UNIQUE,
    "userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
    "expires" TIMESTAMP(3) NOT NULL
);

CREATE TABLE IF NOT EXISTS "VerificationToken" (
    "identifier" TEXT NOT NULL,
    "token" TEXT NOT NULL UNIQUE,
    "expires" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "VerificationToken_identifier_token_key" UNIQUE ("identifier", "token")
);

CREATE TABLE IF NOT EXISTS "Business" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT REFERENCES "User"("id") ON DELETE CASCADE,
    "name" TEXT NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'Local Business',
    "location" TEXT,
    "address" TEXT,
    "phone" TEXT,
    "website" TEXT,
    "email" TEXT,
    "rating" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "reviewCount" INTEGER NOT NULL DEFAULT 0,
    "photoCount" INTEGER NOT NULL DEFAULT 0,
    "placeId" TEXT,
    "googlePlaceId" TEXT,
    "googleAccountId" TEXT,
    "googleLocationId" TEXT,
    "reviewLink" TEXT,
    "quickTags" JSONB DEFAULT '["Friendly staff", "Fast service", "Clean", "Good price"]'::jsonb,
    "autoReplyMode" TEXT NOT NULL DEFAULT 'approve',
    "waPhoneNumberId" TEXT,
    "waWabaId" TEXT,
    "encryptedWaToken" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "GoogleAccount" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
    "googleAccountId" TEXT NOT NULL,
    "accountName" TEXT NOT NULL,
    "accountDisplayName" TEXT,
    "email" TEXT NOT NULL,
    "accountType" TEXT,
    "role" TEXT,
    "verificationState" TEXT,
    "encryptedAccessToken" TEXT,
    "encryptedRefreshToken" TEXT,
    "tokenExpiresAt" TIMESTAMP(3),
    "status" TEXT NOT NULL DEFAULT 'connected',
    "lastSyncedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "GoogleAccount_userId_googleAccountId_key" UNIQUE ("userId", "googleAccountId")
);

CREATE TABLE IF NOT EXISTS "Location" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT REFERENCES "User"("id") ON DELETE CASCADE,
    "businessId" TEXT REFERENCES "Business"("id") ON DELETE CASCADE,
    "googleAccountId" TEXT REFERENCES "GoogleAccount"("id") ON DELETE CASCADE,
    "googleLocationId" TEXT NOT NULL UNIQUE,
    "locationName" TEXT NOT NULL,
    "primaryCategory" TEXT,
    "additionalCategories" JSONB DEFAULT '[]'::jsonb,
    "addressLine1" TEXT,
    "locality" TEXT,
    "administrativeArea" TEXT,
    "postalCode" TEXT,
    "country" TEXT,
    "formattedAddress" TEXT,
    "phone" TEXT,
    "websiteUrl" TEXT,
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "regularHours" JSONB,
    "specialHours" JSONB,
    "voiceOfMerchantState" TEXT,
    "isSuspended" BOOLEAN NOT NULL DEFAULT false,
    "hasPendingEdits" BOOLEAN NOT NULL DEFAULT false,
    "attributes" JSONB DEFAULT '[]'::jsonb,
    "services" JSONB DEFAULT '[]'::jsonb,
    "syncStatus" TEXT NOT NULL DEFAULT 'idle',
    "lastSyncedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "GoogleLocation" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
    "googleAccountId" TEXT NOT NULL REFERENCES "GoogleAccount"("id") ON DELETE CASCADE,
    "googleLocationId" TEXT NOT NULL,
    "locationName" TEXT NOT NULL,
    "primaryCategory" TEXT,
    "additionalCategories" JSONB DEFAULT '[]'::jsonb,
    "addressLine1" TEXT,
    "locality" TEXT,
    "administrativeArea" TEXT,
    "postalCode" TEXT,
    "country" TEXT,
    "formattedAddress" TEXT,
    "phone" TEXT,
    "websiteUrl" TEXT,
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "regularHours" JSONB,
    "specialHours" JSONB,
    "voiceOfMerchantState" TEXT,
    "isSuspended" BOOLEAN NOT NULL DEFAULT false,
    "hasPendingEdits" BOOLEAN NOT NULL DEFAULT false,
    "attributes" JSONB DEFAULT '[]'::jsonb,
    "services" JSONB DEFAULT '[]'::jsonb,
    "syncStatus" TEXT NOT NULL DEFAULT 'idle',
    "lastSyncedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "GoogleLocation_userId_googleLocationId_key" UNIQUE ("userId", "googleLocationId")
);

CREATE TABLE IF NOT EXISTS "Review" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "locationId" TEXT REFERENCES "Location"("id") ON DELETE CASCADE,
    "googleLocationId" TEXT REFERENCES "GoogleLocation"("id") ON DELETE CASCADE,
    "businessId" TEXT REFERENCES "Business"("id") ON DELETE CASCADE,
    "googleReviewId" TEXT NOT NULL UNIQUE,
    "reviewerName" TEXT NOT NULL,
    "reviewerPhotoUrl" TEXT,
    "rating" INTEGER NOT NULL,
    "comment" TEXT,
    "createTime" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updateTime" TIMESTAMP(3),
    "isReplied" BOOLEAN NOT NULL DEFAULT false,
    "replyComment" TEXT,
    "replyUpdateTime" TIMESTAMP(3),
    "replyPublishedAt" TIMESTAMP(3),
    "sentiment" TEXT,
    "processedByAi" BOOLEAN NOT NULL DEFAULT false,
    "aiDraftReply" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "ReviewReply" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "reviewId" TEXT NOT NULL REFERENCES "Review"("id") ON DELETE CASCADE,
    "replyText" TEXT NOT NULL,
    "source" TEXT NOT NULL DEFAULT 'gemini',
    "status" TEXT NOT NULL DEFAULT 'published',
    "publishedByGbp" BOOLEAN NOT NULL DEFAULT false,
    "gbpResponse" JSONB,
    "errorMessage" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "publishedAt" TIMESTAMP(3)
);

CREATE TABLE IF NOT EXISTS "ReviewRequest" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "businessId" TEXT REFERENCES "Business"("id") ON DELETE CASCADE,
    "customerName" TEXT,
    "phone" TEXT,
    "rating" INTEGER,
    "text" TEXT,
    "source" TEXT NOT NULL DEFAULT 'link',
    "status" TEXT NOT NULL DEFAULT 'opened',
    "googleReviewId" TEXT,
    "isMatched" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "ReviewRequest_businessId_idx" ON "ReviewRequest"("businessId");
CREATE INDEX IF NOT EXISTS "ReviewRequest_source_idx" ON "ReviewRequest"("source");
CREATE INDEX IF NOT EXISTS "ReviewRequest_status_idx" ON "ReviewRequest"("status");

CREATE TABLE IF NOT EXISTS "Post" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "locationId" TEXT REFERENCES "Location"("id") ON DELETE CASCADE,
    "googleLocationId" TEXT REFERENCES "GoogleLocation"("id") ON DELETE CASCADE,
    "businessId" TEXT REFERENCES "Business"("id") ON DELETE CASCADE,
    "googlePostId" TEXT,
    "summary" TEXT NOT NULL,
    "topicType" TEXT NOT NULL DEFAULT 'STANDARD',
    "actionType" TEXT,
    "actionUrl" TEXT,
    "mediaUrl" TEXT,
    "imagePrompt" TEXT,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "scheduledFor" TIMESTAMP(3),
    "publishedAt" TIMESTAMP(3),
    "gbpResponse" JSONB,
    "errorMessage" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "Media" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "businessId" TEXT REFERENCES "Business"("id") ON DELETE CASCADE,
    "locationId" TEXT REFERENCES "Location"("id") ON DELETE CASCADE,
    "mediaFormat" TEXT NOT NULL DEFAULT 'PHOTO',
    "category" TEXT NOT NULL DEFAULT 'ADDITIONAL',
    "sourceUrl" TEXT NOT NULL,
    "publicId" TEXT,
    "caption" TEXT,
    "gbpMediaId" TEXT,
    "status" TEXT NOT NULL DEFAULT 'uploaded',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "Media_businessId_idx" ON "Media"("businessId");

CREATE TABLE IF NOT EXISTS "ProfileScore" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "businessId" TEXT REFERENCES "Business"("id") ON DELETE CASCADE,
    "locationId" TEXT REFERENCES "Location"("id") ON DELETE CASCADE,
    "score" INTEGER NOT NULL DEFAULT 0,
    "breakdown" JSONB NOT NULL DEFAULT '{}'::jsonb,
    "checklist" JSONB NOT NULL DEFAULT '[]'::jsonb,
    "aiFixSuggestion" TEXT,
    "calculatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "ProfileScore_businessId_idx" ON "ProfileScore"("businessId");

CREATE TABLE IF NOT EXISTS "RankingKeyword" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "businessId" TEXT NOT NULL REFERENCES "Business"("id") ON DELETE CASCADE,
    "keyword" TEXT NOT NULL,
    "location" TEXT,
    "centerLat" DOUBLE PRECISION NOT NULL,
    "centerLng" DOUBLE PRECISION NOT NULL,
    "gridSize" INTEGER NOT NULL DEFAULT 5,
    "spacingKm" DOUBLE PRECISION NOT NULL DEFAULT 1.0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "RankingKeyword_businessId_idx" ON "RankingKeyword"("businessId");

CREATE TABLE IF NOT EXISTS "RankingSnapshot" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "keywordId" TEXT NOT NULL REFERENCES "RankingKeyword"("id") ON DELETE CASCADE,
    "businessId" TEXT NOT NULL REFERENCES "Business"("id") ON DELETE CASCADE,
    "pointLat" DOUBLE PRECISION NOT NULL,
    "pointLng" DOUBLE PRECISION NOT NULL,
    "gridX" INTEGER NOT NULL,
    "gridY" INTEGER NOT NULL,
    "position" INTEGER NOT NULL,
    "placeName" TEXT,
    "placeId" TEXT,
    "recordedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "RankingSnapshot_keywordId_idx" ON "RankingSnapshot"("keywordId");
CREATE INDEX IF NOT EXISTS "RankingSnapshot_businessId_idx" ON "RankingSnapshot"("businessId");
CREATE INDEX IF NOT EXISTS "RankingSnapshot_recordedAt_idx" ON "RankingSnapshot"("recordedAt");

CREATE TABLE IF NOT EXISTS "Competitor" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "businessId" TEXT NOT NULL REFERENCES "Business"("id") ON DELETE CASCADE,
    "name" TEXT NOT NULL,
    "location" TEXT,
    "rating" DOUBLE PRECISION,
    "reviewCount" INTEGER DEFAULT 0,
    "photoCount" INTEGER DEFAULT 0,
    "website" TEXT,
    "address" TEXT,
    "placeId" TEXT,
    "comparisonSummary" TEXT,
    "lastAnalyzedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "Competitor_businessId_idx" ON "Competitor"("businessId");

CREATE TABLE IF NOT EXISTS "WebsitePage" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "businessId" TEXT NOT NULL REFERENCES "Business"("id") ON DELETE CASCADE,
    "slug" TEXT NOT NULL UNIQUE,
    "title" TEXT NOT NULL,
    "content" JSONB NOT NULL,
    "seoTitle" TEXT,
    "seoDescription" TEXT,
    "schemaJson" JSONB,
    "isPublished" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "WebsitePage_businessId_idx" ON "WebsitePage"("businessId");

CREATE TABLE IF NOT EXISTS "WaContact" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "businessId" TEXT NOT NULL REFERENCES "Business"("id") ON DELETE CASCADE,
    "name" TEXT,
    "phone" TEXT NOT NULL,
    "email" TEXT,
    "tags" JSONB DEFAULT '[]'::jsonb,
    "optIn" BOOLEAN NOT NULL DEFAULT true,
    "lastMessageAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "WaContact_businessId_phone_key" UNIQUE ("businessId", "phone")
);

CREATE TABLE IF NOT EXISTS "WaMessage" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "businessId" TEXT NOT NULL REFERENCES "Business"("id") ON DELETE CASCADE,
    "contactId" TEXT REFERENCES "WaContact"("id") ON DELETE SET NULL,
    "waMessageId" TEXT NOT NULL UNIQUE,
    "direction" TEXT NOT NULL DEFAULT 'inbound',
    "type" TEXT NOT NULL DEFAULT 'text',
    "body" TEXT,
    "status" TEXT NOT NULL DEFAULT 'sent',
    "sentAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deliveredAt" TIMESTAMP(3),
    "readAt" TIMESTAMP(3),
    "errorMessage" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "WaMessage_businessId_idx" ON "WaMessage"("businessId");
CREATE INDEX IF NOT EXISTS "WaMessage_contactId_idx" ON "WaMessage"("contactId");

CREATE TABLE IF NOT EXISTS "Booking" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "businessId" TEXT NOT NULL REFERENCES "Business"("id") ON DELETE CASCADE,
    "contactId" TEXT REFERENCES "WaContact"("id") ON DELETE SET NULL,
    "customerName" TEXT NOT NULL,
    "customerPhone" TEXT NOT NULL,
    "serviceName" TEXT NOT NULL,
    "servicePrice" TEXT,
    "bookingDate" TIMESTAMP(3) NOT NULL,
    "startTime" TEXT NOT NULL,
    "endTime" TEXT,
    "status" TEXT NOT NULL DEFAULT 'confirmed',
    "reminderSent" BOOLEAN NOT NULL DEFAULT false,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "Booking_businessId_idx" ON "Booking"("businessId");
CREATE INDEX IF NOT EXISTS "Booking_bookingDate_idx" ON "Booking"("bookingDate");
CREATE INDEX IF NOT EXISTS "Booking_status_idx" ON "Booking"("status");

CREATE TABLE IF NOT EXISTS "Service" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "businessId" TEXT NOT NULL REFERENCES "Business"("id") ON DELETE CASCADE,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "price" TEXT NOT NULL,
    "durationMinutes" INTEGER NOT NULL DEFAULT 30,
    "category" TEXT,
    "imageUrl" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "Service_businessId_idx" ON "Service"("businessId");

CREATE TABLE IF NOT EXISTS "Broadcast" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "businessId" TEXT NOT NULL REFERENCES "Business"("id") ON DELETE CASCADE,
    "name" TEXT NOT NULL,
    "templateName" TEXT NOT NULL,
    "templateParams" JSONB DEFAULT '[]'::jsonb,
    "targetTags" JSONB DEFAULT '[]'::jsonb,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "totalCount" INTEGER NOT NULL DEFAULT 0,
    "sentCount" INTEGER NOT NULL DEFAULT 0,
    "deliveredCount" INTEGER NOT NULL DEFAULT 0,
    "readCount" INTEGER NOT NULL DEFAULT 0,
    "failedCount" INTEGER NOT NULL DEFAULT 0,
    "scheduledAt" TIMESTAMP(3),
    "sentAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "Broadcast_businessId_idx" ON "Broadcast"("businessId");

CREATE TABLE IF NOT EXISTS "BroadcastRecipient" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "broadcastId" TEXT NOT NULL REFERENCES "Broadcast"("id") ON DELETE CASCADE,
    "contactId" TEXT REFERENCES "WaContact"("id") ON DELETE SET NULL,
    "phone" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "waMessageId" TEXT,
    "errorMessage" TEXT,
    "sentAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "BroadcastRecipient_broadcastId_idx" ON "BroadcastRecipient"("broadcastId");

CREATE TABLE IF NOT EXISTS "AvailabilitySlot" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "businessId" TEXT NOT NULL REFERENCES "Business"("id") ON DELETE CASCADE,
    "dayOfWeek" INTEGER NOT NULL,
    "startTime" TEXT NOT NULL,
    "endTime" TEXT NOT NULL,
    "isAvailable" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "AvailabilitySlot_businessId_idx" ON "AvailabilitySlot"("businessId");

CREATE TABLE IF NOT EXISTS "ActivityLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "businessId" TEXT REFERENCES "Business"("id") ON DELETE CASCADE,
    "userId" TEXT REFERENCES "User"("id") ON DELETE SET NULL,
    "action" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT,
    "details" JSONB,
    "status" TEXT NOT NULL DEFAULT 'success',
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "ActivityLog_businessId_idx" ON "ActivityLog"("businessId");
CREATE INDEX IF NOT EXISTS "ActivityLog_action_idx" ON "ActivityLog"("action");
CREATE INDEX IF NOT EXISTS "ActivityLog_createdAt_idx" ON "ActivityLog"("createdAt");

CREATE TABLE IF NOT EXISTS "PerformanceReport" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "locationId" TEXT NOT NULL REFERENCES "GoogleLocation"("id") ON DELETE CASCADE,
    "metricDate" TIMESTAMP(3) NOT NULL,
    "metricType" TEXT NOT NULL,
    "value" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PerformanceReport_locationId_metricDate_metricType_key" UNIQUE ("locationId", "metricDate", "metricType")
);

CREATE TABLE IF NOT EXISTS "AutomationRule" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
    "locationId" TEXT REFERENCES "GoogleLocation"("id") ON DELETE SET NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "triggerType" TEXT NOT NULL,
    "conditions" JSONB DEFAULT '{}'::jsonb,
    "actions" JSONB DEFAULT '[]'::jsonb,
    "status" TEXT NOT NULL DEFAULT 'active',
    "runCount" INTEGER NOT NULL DEFAULT 0,
    "lastRunAt" TIMESTAMP(3),
    "n8nWebhookUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "AutomationRun" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "automationId" TEXT NOT NULL REFERENCES "AutomationRule"("id") ON DELETE CASCADE,
    "triggerType" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "stepLogs" JSONB DEFAULT '[]'::jsonb,
    "durationMs" INTEGER NOT NULL DEFAULT 0,
    "errorMessage" TEXT,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3)
);

CREATE TABLE IF NOT EXISTS "AutomationApproval" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
    "automationId" TEXT REFERENCES "AutomationRule"("id") ON DELETE SET NULL,
    "itemType" TEXT NOT NULL,
    "referenceId" TEXT,
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "originalData" JSONB,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "reviewedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "AuditLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT REFERENCES "User"("id") ON DELETE SET NULL,
    "action" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT,
    "details" JSONB,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "N8nWebhookExecution" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "idempotencyKey" TEXT NOT NULL UNIQUE,
    "workflowType" TEXT NOT NULL,
    "direction" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "response" JSONB,
    "errorMessage" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3)
);

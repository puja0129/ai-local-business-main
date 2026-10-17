import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

// Load environment variables from .env.local and .env
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");

if (fs.existsSync(path.join(rootDir, ".env.local"))) {
  dotenv.config({ path: path.join(rootDir, ".env.local") });
}
dotenv.config({ path: path.join(rootDir, ".env") });

const app = express();
const PORT = process.env.EXPRESS_PORT || 3001;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Helper to sanitize resource IDs (removes "accounts/", "locations/", "reviews/" prefixes)
function sanitizeId(id, prefix) {
  if (!id) return "";
  const p = `${prefix}/`;
  return id.startsWith(p) ? id.replace(p, "") : id;
}

// ----------------------------------------------------
// 1. Health & Diagnostics Endpoint
// ----------------------------------------------------
app.get("/api/health", (req, res) => {
  const geminiConfigured = Boolean(process.env.GEMINI_API_KEY);
  const googleOAuthConfigured = Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
  
  res.json({
    status: "HEALTHY",
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
    services: {
      geminiAi: {
        status: geminiConfigured ? "CONFIGURED" : "PENDING_KEY",
        model: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
      },
      googleOAuth: {
        status: googleOAuthConfigured ? "CONFIGURED" : "MISSING_CREDENTIALS",
        clientId: process.env.GOOGLE_CLIENT_ID ? `${process.env.GOOGLE_CLIENT_ID.slice(0, 15)}...` : null,
        redirectUri: process.env.GOOGLE_REDIRECT_URI || "http://localhost:3000/api/auth/callback/google",
      },
      googleBusinessProfileApi: {
        status: "ACTIVE_READY",
        endpoints: {
          accounts: "https://mybusinessaccountmanagement.googleapis.com/v1/accounts",
          locations: "https://mybusinessbusinessinformation.googleapis.com/v1/accounts/{accountId}/locations",
          reviews: "https://mybusiness.googleapis.com/v4/accounts/{accountId}/locations/{locationId}/reviews",
          reply: "https://mybusiness.googleapis.com/v4/accounts/{accountId}/locations/{locationId}/reviews/{reviewId}/reply",
        },
      },
    },
  });
});

// ----------------------------------------------------
// 2. OAuth Token Exchange (Authorization Code -> Tokens)
// ----------------------------------------------------
app.post("/api/oauth/token", async (req, res) => {
  const { code, client_id, client_secret, redirect_uri } = req.body;
  
  const effectiveCode = code || req.query.code;
  const effectiveClientId = client_id || process.env.GOOGLE_CLIENT_ID;
  const effectiveClientSecret = client_secret || process.env.GOOGLE_CLIENT_SECRET;
  const effectiveRedirectUri = redirect_uri || process.env.GOOGLE_REDIRECT_URI || "http://localhost:3000/api/auth/callback/google";

  if (!effectiveCode) {
    return res.status(400).json({ error: "Missing required 'code' parameter." });
  }

  try {
    const params = new URLSearchParams({
      code: effectiveCode,
      client_id: effectiveClientId,
      client_secret: effectiveClientSecret,
      redirect_uri: effectiveRedirectUri,
      grant_type: "authorization_code",
    });

    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: params.toString(),
    });

    const data = await tokenResponse.json();
    if (!tokenResponse.ok) {
      return res.status(tokenResponse.status).json(data);
    }

    return res.json({
      access_token: data.access_token,
      refresh_token: data.refresh_token || null,
      expires_in: data.expires_in,
      token_type: data.token_type,
      scope: data.scope,
    });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

// ----------------------------------------------------
// 3. OAuth Token Refresh
// ----------------------------------------------------
app.post("/api/oauth/refresh", async (req, res) => {
  const { refresh_token, client_id, client_secret } = req.body;
  const effectiveRefreshToken = refresh_token || req.headers["x-refresh-token"];
  const effectiveClientId = client_id || process.env.GOOGLE_CLIENT_ID;
  const effectiveClientSecret = client_secret || process.env.GOOGLE_CLIENT_SECRET;

  if (!effectiveRefreshToken) {
    return res.status(400).json({ error: "Missing required 'refresh_token' parameter." });
  }

  try {
    const params = new URLSearchParams({
      refresh_token: effectiveRefreshToken,
      client_id: effectiveClientId,
      client_secret: effectiveClientSecret,
      grant_type: "refresh_token",
    });

    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: params.toString(),
    });

    const data = await tokenResponse.json();
    if (!tokenResponse.ok) {
      return res.status(tokenResponse.status).json(data);
    }

    return res.json({
      access_token: data.access_token,
      expires_in: data.expires_in,
      token_type: data.token_type,
      refresh_token: data.refresh_token || effectiveRefreshToken,
    });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

// ----------------------------------------------------
// 4. Retrieve Authorized GBP Accounts
// ----------------------------------------------------
app.get("/api/gbp/accounts", async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    return res.status(401).json({ error: "Authorization header with Bearer token is required." });
  }

  try {
    const response = await fetch("https://mybusinessaccountmanagement.googleapis.com/v1/accounts", {
      headers: { Authorization: authHeader },
    });

    const data = await response.json();
    if (!response.ok) {
      return res.status(response.status).json(data);
    }

    const accounts = (data.accounts || []).map((acc) => ({
      ...acc,
      id: sanitizeId(acc.name, "accounts"),
    }));

    return res.json({ accounts, count: accounts.length });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

// ----------------------------------------------------
// 5. Retrieve Business Locations
// ----------------------------------------------------
app.get("/api/gbp/locations", async (req, res) => {
  const authHeader = req.headers.authorization;
  const accountId = req.query.accountId || req.query.account_id;
  const readMask = req.query.readMask || "name,title,storefrontAddress,websiteUri,phoneNumbers,regularHours";
  const pageSize = req.query.pageSize || "100";
  const pageToken = req.query.pageToken;

  if (!authHeader) {
    return res.status(401).json({ error: "Authorization header with Bearer token is required." });
  }
  if (!accountId) {
    return res.status(400).json({ error: "Query parameter 'accountId' is required." });
  }

  const cleanAccountId = sanitizeId(accountId, "accounts");
  let url = `https://mybusinessbusinessinformation.googleapis.com/v1/accounts/${cleanAccountId}/locations?readMask=${encodeURIComponent(readMask)}&pageSize=${pageSize}`;
  if (pageToken) url += `&pageToken=${encodeURIComponent(pageToken)}`;

  try {
    const response = await fetch(url, { headers: { Authorization: authHeader } });
    const data = await response.json();
    if (!response.ok) {
      return res.status(response.status).json(data);
    }

    const locations = (data.locations || []).map((loc) => ({
      ...loc,
      id: sanitizeId(loc.name, "locations"),
    }));

    return res.json({
      locations,
      count: locations.length,
      nextPageToken: data.nextPageToken || null,
    });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

// ----------------------------------------------------
// 6. Fetch Customer Reviews
// ----------------------------------------------------
app.get("/api/gbp/reviews", async (req, res) => {
  const authHeader = req.headers.authorization;
  const accountId = req.query.accountId || req.query.account_id;
  const locationId = req.query.locationId || req.query.location_id;
  const pageSize = req.query.pageSize || "50";
  const pageToken = req.query.pageToken;

  if (!authHeader) return res.status(401).json({ error: "Missing Bearer token." });
  if (!accountId || !locationId) {
    return res.status(400).json({ error: "Both 'accountId' and 'locationId' are required." });
  }

  const cleanAccountId = sanitizeId(accountId, "accounts");
  const cleanLocationId = sanitizeId(locationId, "locations");

  let url = `https://mybusiness.googleapis.com/v4/accounts/${cleanAccountId}/locations/${cleanLocationId}/reviews?pageSize=${pageSize}`;
  if (pageToken) url += `&pageToken=${encodeURIComponent(pageToken)}`;

  try {
    const response = await fetch(url, { headers: { Authorization: authHeader } });
    const data = await response.json();
    if (!response.ok) return res.status(response.status).json(data);

    const reviews = (data.reviews || []).map((r) => {
      const parts = (r.name || "").split("/");
      const rawReviewId = parts.length >= 6 ? parts[5] : r.reviewId || r.name;
      return {
        ...r,
        cleanReviewId: rawReviewId,
        isReplied: Boolean(r.reviewReply && r.reviewReply.comment),
      };
    });

    return res.json({
      reviews,
      count: reviews.length,
      averageRating: data.averageRating || null,
      totalReviewCount: data.totalReviewCount || reviews.length,
      nextPageToken: data.nextPageToken || null,
    });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

// ----------------------------------------------------
// 7. Identify Unanswered Reviews
// ----------------------------------------------------
app.get("/api/gbp/reviews/unanswered", async (req, res) => {
  const authHeader = req.headers.authorization;
  const accountId = req.query.accountId || req.query.account_id;
  const locationId = req.query.locationId || req.query.location_id;

  if (!authHeader) return res.status(401).json({ error: "Missing Bearer token." });
  if (!accountId || !locationId) {
    return res.status(400).json({ error: "Both 'accountId' and 'locationId' are required." });
  }

  const cleanAccountId = sanitizeId(accountId, "accounts");
  const cleanLocationId = sanitizeId(locationId, "locations");

  try {
    const response = await fetch(
      `https://mybusiness.googleapis.com/v4/accounts/${cleanAccountId}/locations/${cleanLocationId}/reviews?pageSize=50`,
      { headers: { Authorization: authHeader } }
    );
    const data = await response.json();
    if (!response.ok) return res.status(response.status).json(data);

    const unanswered = (data.reviews || []).filter((r) => !r.reviewReply || !r.reviewReply.comment).map((r) => {
      const parts = (r.name || "").split("/");
      const rawReviewId = parts.length >= 6 ? parts[5] : r.reviewId || r.name;
      return {
        ...r,
        cleanReviewId: rawReviewId,
        starRatingNumber: r.starRating === "FIVE" ? 5 : r.starRating === "FOUR" ? 4 : r.starRating === "THREE" ? 3 : r.starRating === "TWO" ? 2 : 1,
      };
    });

    return res.json({
      unansweredReviews: unanswered,
      count: unanswered.length,
      hasPending: unanswered.length > 0,
      firstPending: unanswered[0] || null,
    });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

// ----------------------------------------------------
// 8. Generate Gemini AI Review Reply
// ----------------------------------------------------
app.post("/api/ai/generate-reply", async (req, res) => {
  const {
    businessName = "Our Business",
    reviewerName = "Valued Customer",
    rating = 5,
    comment = "",
    tone = "professional",
    language = "English",
  } = req.body;

  const apiKey = req.query.apiKey || req.headers["x-gemini-key"] || process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

  if (!apiKey) {
    return res.status(400).json({ error: "Gemini API key is required (in .env or x-gemini-key header)." });
  }

  const prompt = `You are the business owner of "${businessName}". 
Write a personalized, warm, polite, and authentic reply to this customer review:
Customer Name: ${reviewerName}
Rating: ${rating} out of 5 stars
Customer Comment: "${comment || "Great experience!"}"
Tone: ${tone}
Language: ${language}

Guidelines:
- Express genuine gratitude.
- For 1-3 star reviews, apologize with empathy and invite them to resolve the issue directly.
- For 4-5 star reviews, appreciate their loyalty and highlight customer satisfaction.
- Keep the response between 2 and 4 sentences (under 120 words).
- DO NOT use placeholders like [Your Name] or [Business Name]. Sign off as "The Management Team".
- Return ONLY the final reply text.`;

  try {
    const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
    const aiRes = await fetch(geminiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 300,
        },
      }),
    });

    const aiData = await aiRes.json();
    if (!aiRes.ok) {
      return res.status(aiRes.status).json(aiData);
    }

    const reply = aiData.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "";
    return res.json({
      reply,
      model,
      reviewerName,
      rating,
      language,
      tone,
    });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

// ----------------------------------------------------
// 9. Publish Review Reply to Google Business Profile API
// ----------------------------------------------------
app.put("/api/gbp/reply", async (req, res) => {
  const authHeader = req.headers.authorization;
  const { accountId, locationId, reviewId, comment } = req.body;

  if (!authHeader) return res.status(401).json({ error: "Missing Bearer token." });
  if (!accountId || !locationId || !reviewId || !comment) {
    return res.status(400).json({
      error: "Missing required fields: accountId, locationId, reviewId, comment.",
    });
  }

  const cleanAccountId = sanitizeId(accountId, "accounts");
  const cleanLocationId = sanitizeId(locationId, "locations");
  const cleanReviewId = sanitizeId(reviewId, "reviews");

  const url = `https://mybusiness.googleapis.com/v4/accounts/${cleanAccountId}/locations/${cleanLocationId}/reviews/${cleanReviewId}/reply`;

  try {
    const response = await fetch(url, {
      method: "PUT",
      headers: {
        Authorization: authHeader,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ comment: comment.trim() }),
    });

    const data = await response.json();
    if (!response.ok) {
      return res.status(response.status).json(data);
    }

    return res.json({
      success: true,
      publishedAt: new Date().toISOString(),
      reply: data,
    });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

// ----------------------------------------------------
// 10. Verify Published Review Reply
// ----------------------------------------------------
app.get("/api/gbp/reviews/verify", async (req, res) => {
  const authHeader = req.headers.authorization;
  const accountId = req.query.accountId || req.query.account_id;
  const locationId = req.query.locationId || req.query.location_id;
  const reviewId = req.query.reviewId || req.query.review_id;

  if (!authHeader) return res.status(401).json({ error: "Missing Bearer token." });
  if (!accountId || !locationId || !reviewId) {
    return res.status(400).json({ error: "accountId, locationId, and reviewId are required." });
  }

  const cleanAccountId = sanitizeId(accountId, "accounts");
  const cleanLocationId = sanitizeId(locationId, "locations");
  const cleanReviewId = sanitizeId(reviewId, "reviews");

  const url = `https://mybusiness.googleapis.com/v4/accounts/${cleanAccountId}/locations/${cleanLocationId}/reviews/${cleanReviewId}`;

  try {
    const response = await fetch(url, { headers: { Authorization: authHeader } });
    const data = await response.json();
    if (!response.ok) return res.status(response.status).json(data);

    const hasReply = Boolean(data.reviewReply && data.reviewReply.comment);
    return res.json({
      isVerified: hasReply,
      review: data,
      publishedReply: data.reviewReply || null,
    });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

// ----------------------------------------------------
// 11. Create & Publish Post to Google Business Profile (Local Post)
// ----------------------------------------------------
app.post("/api/gbp/posts", async (req, res) => {
  const authHeader = req.headers.authorization;
  const { accountId, locationId, summary, topicType = "STANDARD", actionType = "LEARN_MORE", actionUrl, imageUrl } = req.body;

  if (!authHeader) return res.status(401).json({ error: "Missing Bearer token." });
  if (!accountId || !locationId || !summary) {
    return res.status(400).json({ error: "Missing required fields: accountId, locationId, summary." });
  }

  const cleanAccountId = sanitizeId(accountId, "accounts");
  const cleanLocationId = sanitizeId(locationId, "locations");

  const postPayload = {
    languageCode: "en",
    summary: summary.trim(),
    topicType: topicType || "STANDARD",
  };

  if (actionUrl && actionUrl.trim()) {
    postPayload.callToAction = {
      actionType: actionType || "LEARN_MORE",
      url: actionUrl.trim(),
    };
  }

  if (imageUrl && imageUrl.trim().startsWith("http")) {
    postPayload.media = [
      {
        mediaFormat: "PHOTO",
        sourceUrl: imageUrl.trim(),
      },
    ];
  }

  const url = `https://mybusiness.googleapis.com/v4/accounts/${cleanAccountId}/locations/${cleanLocationId}/localPosts`;

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: authHeader,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(postPayload),
    });

    const data = await response.json();
    if (!response.ok) {
      return res.status(response.status).json(data);
    }

    return res.json({
      success: true,
      publishedAt: new Date().toISOString(),
      googlePost: data,
    });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

// Start Express Server
app.listen(PORT, () => {
  console.log(`[GBP Review Automation API] Running on http://localhost:${PORT}`);
});

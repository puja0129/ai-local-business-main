# Google Business Profile + Gemini AI Automation
## Complete Postman API Integration & Developer Guide

This guide accompanies the importable Postman collection and environment files located in the `postman/` directory:
- 📁 **Collection**: [`postman/Google_Business_Profile_AI_Automation.postman_collection.json`](file:///c:/Users/Ayush/Downloads/ai-local-business-main/postman/Google_Business_Profile_AI_Automation.postman_collection.json)
- 📁 **Environment**: [`postman/Google_Business_Profile_AI_Automation.postman_environment.json`](file:///c:/Users/Ayush/Downloads/ai-local-business-main/postman/Google_Business_Profile_AI_Automation.postman_environment.json)

---

## 1. Quick Postman Setup (Import in 30 Seconds)

1. Open **Postman**.
2. Click **Import** (top left).
3. Drag and drop both files from `postman/` into Postman:
   - `Google_Business_Profile_AI_Automation.postman_collection.json`
   - `Google_Business_Profile_AI_Automation.postman_environment.json`
4. In the top-right environment selector dropdown, select **`Google Business Profile AI Automation - Environment`**.
5. Click the eye icon (**Environment quick look**) and fill in:
   - `google_client_id`: Your Google Cloud OAuth Client ID (from `.env.local`)
   - `google_client_secret`: Your Google Cloud OAuth Client Secret
   - `google_redirect_uri`: `http://localhost:3000/api/auth/callback/google`
   - `gemini_api_key`: Your Google AI Studio API key (`AQ.Ab8...`)
   - `gemini_model`: `gemini-3.5-flash-lite`

---

## 2. Step-by-Step OAuth 2.0 Token Generation

### Step A: Generate Authorization Code in Browser
Paste this URL in your web browser (replace `YOUR_CLIENT_ID`):

```text
https://accounts.google.com/o/oauth2/v2/auth?client_id=YOUR_CLIENT_ID&redirect_uri=http://localhost:3000/api/auth/callback/google&response_type=code&scope=openid%20email%20profile%20https://www.googleapis.com/auth/business.manage&access_type=offline&prompt=consent
```

1. Select your Google Account.
2. Grant permission to manage Business Profiles.
3. Upon redirect, your browser URL will look like:
   `http://localhost:3000/api/auth/callback/google?code=4/0Ab8RN6L...`
4. Copy the value of `code=` (e.g. `4/0Ab8RN6L...`).
5. In Postman Environment, paste it into **`google_auth_code`**.

### Step B: Execute Request 1.1 in Postman
1. Run **`1.1 Exchange Authorization Code for Tokens`**.
2. The automated test script runs instantly:
   - Saves `google_access_token` to your environment.
   - Saves `google_refresh_token` to your environment.
3. All subsequent requests in the collection now use `{{google_access_token}}` automatically!

---

## 3. Postman Collection Architecture & Endpoints

| # | Request Name | Method | Endpoint | Automated Script Action |
|---|---|---|---|---|
| **1.1** | Exchange Auth Code | `POST` | `https://oauth2.googleapis.com/token` | Stores `google_access_token` & `google_refresh_token` |
| **1.2** | Refresh Access Token | `POST` | `https://oauth2.googleapis.com/token` | Refreshes `google_access_token` on 401 |
| **2.1** | Get Business Accounts | `GET` | `https://mybusinessaccountmanagement.googleapis.com/v1/accounts` | Stores first `account_id` |
| **2.2** | Get Business Locations | `GET` | `https://mybusinessbusinessinformation.googleapis.com/v1/accounts/{{account_id}}/locations` | Stores first `location_id` |
| **2.3** | Get Business Reviews | `GET` | `https://mybusiness.googleapis.com/v4/accounts/{{account_id}}/locations/{{location_id}}/reviews` | Stores first `review_id` |
| **2.4** | Get Performance Time-Series | `GET` | `https://businessprofileperformance.googleapis.com/v1/locations/{{location_id}}:fetchMultiDailyMetricsTimeSeries` | Validates views, calls, directions |
| **2.5** | Reply to a Review | `PUT` | `https://mybusiness.googleapis.com/v4/accounts/{{account_id}}/locations/{{location_id}}/reviews/{{review_id}}/reply` | Publishes live reply to Google |
| **3.1** | Generate AI Content | `POST` | `https://generativelanguage.googleapis.com/v1beta/models/{{gemini_model}}:generateContent` | Stores generated reply in `reply_text` |

---

## 4. Node.js / Express Backend Architecture

If implementing as a standalone Express service or alongside Next.js API routes:

```typescript
// server.ts (Express + Node.js)
import express, { Request, Response } from "express";
import cors from "cors";
import axios from "axios";

const app = express();
app.use(express.json());
app.use(cors());

// 1. Google OAuth Token Exchange
app.post("/api/auth/google/token", async (req: Request, res: Response) => {
  const { code } = req.body;
  try {
    const response = await axios.post("https://oauth2.googleapis.com/token", new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      redirect_uri: process.env.GOOGLE_REDIRECT_URI!,
      grant_type: "authorization_code",
    }));
    return res.json(response.data);
  } catch (err: any) {
    return res.status(err.response?.status || 500).json(err.response?.data || { error: err.message });
  }
});

// 2. Discover Authorized Accounts & Locations
app.get("/api/gbp/locations", async (req: Request, res: Response) => {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (!token) return res.status(401).json({ error: "Missing Bearer token" });

  try {
    const accRes = await axios.get("https://mybusinessaccountmanagement.googleapis.com/v1/accounts", {
      headers: { Authorization: `Bearer ${token}` }
    });
    const accounts = accRes.data.accounts || [];
    if (accounts.length === 0) return res.json({ locations: [] });

    const accountId = accounts[0].name.replace("accounts/", "");
    const locRes = await axios.get(
      `https://mybusinessbusinessinformation.googleapis.com/v1/accounts/${accountId}/locations?readMask=name,title,storefrontAddress,websiteUri,phoneNumbers`,
      { headers: { Authorization: `Bearer ${token}` } }
    );

    return res.json({ accountId, locations: locRes.data.locations || [] });
  } catch (err: any) {
    return res.status(err.response?.status || 500).json(err.response?.data || { error: err.message });
  }
});

// 3. Gemini AI Review Reply
app.post("/api/ai/reply", async (req: Request, res: Response) => {
  const { reviewText, reviewerName, rating, businessName } = req.body;
  const apiKey = process.env.GEMINI_API_KEY;

  try {
    const response = await axios.post(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`,
      {
        contents: [{
          parts: [{
            text: `You are the owner of "${businessName || "Our Business"}". Write a polite, genuine 2-sentence reply to this ${rating}-star review from ${reviewerName || "a customer"}: "${reviewText}". Do not mention AI.`
          }]
        }]
      }
    );
    const reply = response.data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    return res.json({ reply });
  } catch (err: any) {
    return res.status(err.response?.status || 500).json(err.response?.data || { error: err.message });
  }
});

// 4. Publish Reply to Google
app.put("/api/gbp/reviews/reply", async (req: Request, res: Response) => {
  const token = req.headers.authorization?.replace("Bearer ", "");
  const { accountId, locationId, reviewId, comment } = req.body;

  try {
    const response = await axios.put(
      `https://mybusiness.googleapis.com/v4/accounts/${accountId}/locations/${locationId}/reviews/${reviewId}/reply`,
      { comment },
      { headers: { Authorization: `Bearer ${token}` } }
    );
    return res.json({ success: true, data: response.data });
  } catch (err: any) {
    return res.status(err.response?.status || 500).json(err.response?.data || { error: err.message });
  }
});

app.listen(5000, () => console.log("API server running on port 5000"));
```

---

## 5. React Dashboard Implementation (Double-Confirmation Pattern)

```tsx
// components/ReviewReplyModal.tsx
import React, { useState } from "react";
import { Sparkles, Send, CheckCircle2 } from "lucide-react";

export function ReviewReplyModal({ review, accountId, locationId, accessToken, onClose }: any) {
  const [draftReply, setDraftReply] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [confirmed, setConfirmed] = useState(false);

  const handleGenerateAI = async () => {
    setIsGenerating(true);
    const res = await fetch("/api/ai/reply", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        reviewText: review.comment,
        reviewerName: review.reviewerName,
        rating: review.rating,
      }),
    });
    const data = await res.json();
    setDraftReply(data.reply);
    setIsGenerating(false);
  };

  const handlePublish = async () => {
    if (!confirmed) {
      alert("Please confirm before publishing live to Google Business Profile.");
      return;
    }
    setIsPublishing(true);
    await fetch("/api/gbp/reviews/reply", {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        accountId,
        locationId,
        reviewId: review.id,
        comment: draftReply,
      }),
    });
    setIsPublishing(false);
    onClose();
  };

  return (
    <div className="p-5 border rounded-2xl bg-card space-y-4 shadow-lg">
      <h3 className="font-bold text-sm">Reply to {review.reviewerName} ({review.rating} ★)</h3>
      <p className="text-xs text-muted-foreground">"{review.comment}"</p>

      <button
        onClick={handleGenerateAI}
        disabled={isGenerating}
        className="px-3 py-1.5 bg-purple-600 text-white rounded-lg text-xs flex items-center gap-1.5"
      >
        <Sparkles className="w-3.5 h-3.5" />
        {isGenerating ? "Drafting with Gemini..." : "Draft Reply with Gemini AI"}
      </button>

      <textarea
        value={draftReply}
        onChange={(e) => setDraftReply(e.target.value)}
        className="w-full h-24 p-2 text-xs border rounded-lg bg-background"
        placeholder="Edit reply draft before sending..."
      />

      {/* Mandatory Double Confirmation */}
      <label className="flex items-center gap-2 text-xs cursor-pointer font-medium">
        <input
          type="checkbox"
          checked={confirmed}
          onChange={(e) => setConfirmed(e.target.checked)}
        />
        I have reviewed this reply and approve publishing it live to Google.
      </label>

      <div className="flex justify-end gap-2">
        <button onClick={onClose} className="px-3 py-1.5 text-xs border rounded-lg">Cancel</button>
        <button
          onClick={handlePublish}
          disabled={!confirmed || isPublishing || !draftReply.trim()}
          className="px-4 py-1.5 bg-blue-600 text-white rounded-lg text-xs flex items-center gap-1.5 disabled:opacity-50"
        >
          <Send className="w-3.5 h-3.5" />
          {isPublishing ? "Publishing..." : "Publish Live to Google"}
        </button>
      </div>
    </div>
  );
}
```

---

## 6. Google Cloud Console Configuration Checklist

1. **APIs to Enable** in [Google Cloud Console API Library](https://console.cloud.google.com/apis/library):
   - `My Business Account Management API` (`mybusinessaccountmanagement.googleapis.com`)
   - `My Business Business Information API` (`mybusinessbusinessinformation.googleapis.com`)
   - `Google My Business API` (`mybusiness.googleapis.com`)
   - `Business Profile Performance API` (`businessprofileperformance.googleapis.com`)
   - `Generative Language API` (for Gemini API)

2. **OAuth Consent Screen Configuration**:
   - User Type: **External**
   - Publishing Status: **Testing** (or click **PUBLISH APP** to make public)
   - If in Testing: Go to **Test Users** -> Click **+ ADD USERS** -> Add all Gmail addresses that will authenticate.
   - Authorized Scopes:
     - `openid`
     - `https://www.googleapis.com/auth/userinfo.email`
     - `https://www.googleapis.com/auth/userinfo.profile`
     - `https://www.googleapis.com/auth/business.manage`

3. **OAuth 2.0 Client ID**:
   - Application type: **Web application**
   - Authorized redirect URIs:
     - `http://localhost:3000/api/auth/callback/google`
     - `https://oauth.pstmn.io/v1/callback` (Optional, if using Postman's built-in OAuth helper)

---

## 7. Troubleshooting Guide (HTTP Status Codes)

| Status | Cause | Fix |
|---|---|---|
| **400 Bad Request (`invalid_grant`)** | Authorization code expired or was already used once. | Re-run Step A to get a fresh `code`, update `google_auth_code` in Postman, and click Send immediately. |
| **401 Unauthorized** | The `google_access_token` expired (tokens expire after 1 hour). | Run request **`1.2 Refresh Expired Access Token`** in Postman to generate a fresh token. |
| **403 Forbidden (`access_denied` / Project 163...)** | Google OAuth Consent Screen is in "Testing" mode and the Gmail account is not in the Test Users list. | Add the Gmail address to **Test users** in Google Cloud Console or click **PUBLISH APP**. |
| **403 Forbidden (`SERVICE_DISABLED`)** | The requested API is not enabled in your Google Cloud project. | Follow the URL in the error response (e.g. `https://console.cloud.google.com/apis/library/...`) and click **ENABLE**. |
| **404 Not Found** | Location ID or Review ID does not exist under this account. | Run **`2.2 Get Business Locations`** and **`2.3 Get Business Reviews`** first to populate valid IDs. |
| **429 Too Many Requests** | Google Gemini or Places API quota exceeded. | Wait 60 seconds; check quota limits in Google Cloud Console. |

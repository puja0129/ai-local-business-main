# Google Business Profile + Google Gemini AI Suite
## Complete Postman Direct Integration & Developer Guide (No Backend Required)

This guide accompanies the production-ready Postman 2.1 collection and environment files in the `postman/` directory:
- 📁 **Collection**: [`postman/Google_Business_Profile_AI_Automation.postman_collection.json`](file:///c:/Users/Ayush/Downloads/ai-local-business-main/postman/Google_Business_Profile_AI_Automation.postman_collection.json)
- 📁 **Environment (Template)**: [`postman/Google_Business_Profile_AI_Automation.postman_environment.json`](file:///c:/Users/Ayush/Downloads/ai-local-business-main/postman/Google_Business_Profile_AI_Automation.postman_environment.json)
- 📁 **Environment (Local Ready)**: [`postman/Google_Business_Profile_AI_Automation.local.postman_environment.json`](file:///c:/Users/Ayush/Downloads/ai-local-business-main/postman/Google_Business_Profile_AI_Automation.local.postman_environment.json)

> **Architectural Note**: This integration operates **100% directly between Postman and Google's official cloud endpoints**. No Laravel, PHP, Node.js, Express, or backend server is needed to execute any step.

---

## 1. Google Cloud Console Configuration (Required First Step)

Before running requests in Postman, ensure your Google Cloud project is properly configured.

### A. Enable the 4 Required Google APIs
Visit the [Google Cloud Console API Library](https://console.cloud.google.com/apis/library) and enable:
1. **My Business Account Management API** (`mybusinessaccountmanagement.googleapis.com`)
2. **My Business Business Information API** (`mybusinessbusinessinformation.googleapis.com`)
3. **Google My Business API** (`mybusiness.googleapis.com`)
4. **Business Profile Performance API** (`businessprofileperformance.googleapis.com`)

### B. Configure OAuth Consent Screen & Test Users
1. Go to [Google Cloud Console > OAuth Consent Screen](https://console.cloud.google.com/apis/credentials/consent).
2. Set User Type to **External**.
3. Add Scopes:
   - `openid`
   - `https://www.googleapis.com/auth/userinfo.email`
   - `https://www.googleapis.com/auth/userinfo.profile`
   - `https://www.googleapis.com/auth/business.manage`
4. **CRITICAL (Testing Status)**:
   - If **Publishing status** is **"Testing"**, Google strictly blocks any account not listed under Test Users (`Error 403: access_denied`).
   - Scroll to **Test users** -> Click **+ ADD USERS** -> Enter the exact Gmail / Google Workspace address you will use to log in. Click **SAVE**.

### C. Configure Authorized Redirect URIs
1. Go to [Google Cloud Console > Credentials](https://console.cloud.google.com/apis/credentials).
2. Select your OAuth 2.0 Web Client ID.
3. Under **Authorized redirect URIs**, add ALL of the following:
   - `https://oauth.pstmn.io/v1/callback` *(Required for Postman in-app OAuth helper)*
   - `https://oauth.pstmn.io/v1/browser-callback` *(Required if "Authorize using browser" is toggled in Postman)*
   - `http://localhost:3000/api/auth/callback/google` *(For manual code redirect)*
4. Click **SAVE**. Changes take effect within seconds.

---

## 2. Importing into Postman

1. Open **Postman Desktop**.
2. Click **Import** (top left).
3. Drag and drop:
   - `Google_Business_Profile_AI_Automation.postman_collection.json`
   - `Google_Business_Profile_AI_Automation.local.postman_environment.json`
4. In the top-right environment selector dropdown, select:
   **`Google Business Profile AI Suite (Local Ready)`**.

---

## 3. Obtaining Access Tokens: Two Supported Methods

### Method 1: Using Postman's Native OAuth 2.0 Helper (Recommended)

The collection is pre-configured with Postman's built-in OAuth 2.0 helper at the collection root:

1. Click on the collection name: **`Google Business Profile AI Suite`**.
2. Switch to the **Authorization** tab.
3. Notice the fields are pre-filled:
   - **Type**: `OAuth 2.0`
   - **Grant Type**: `Authorization Code`
   - **Callback URL**: `https://oauth.pstmn.io/v1/callback`
   - **Auth URL**: `https://accounts.google.com/o/oauth2/v2/auth`
   - **Access Token URL**: `https://oauth2.googleapis.com/token`
   - **Client ID**: `{{google_client_id}}`
   - **Client Secret**: `{{google_client_secret}}`
   - **Scope**: `https://www.googleapis.com/auth/business.manage openid email profile`
   - **Client Authentication**: `Send client credentials in body`
4. Scroll to the bottom and click the orange button: **"Get New Access Token"**.
5. A Google login popup will open. Select your Google account and grant permissions.
6. Postman will capture the token automatically. Click **"Use Token"**.
7. Copy the token string and paste it into `google_access_token` in your Postman Environment (or use the discrete requests in Folder 01).

---

### Method 2: Using the Collection Requests (Fully Automated / Scripted)

If you prefer scripted requests or want automated token refresh:

1. **Request 1.1 `Generate Browser OAuth Consent URL`**:
   - Click **Send**.
   - Open the **Postman Console** (bottom-left icon).
   - Copy the URL printed in the console and paste it in your browser.
   - Authorize your account. Google redirects to: `https://oauth.pstmn.io/v1/callback?code=4/0A...`
   - Copy the value of `code=` from the address bar.
   - Paste it into `google_auth_code` in your Postman Environment.

2. **Request 1.2 `Exchange Authorization Code for Tokens`**:
   - Click **Send**.
   - The test script extracts `access_token` and `refresh_token` and automatically saves them to:
     - `google_access_token`
     - `google_refresh_token`

3. **Request 1.3 `Refresh Expired Access Token`**:
   - Google access tokens expire after 3600 seconds (1 hour).
   - When a token expires, run Request 1.3. It uses `{{google_refresh_token}}` to obtain and store a brand-new `{{google_access_token}}`.

4. **Request 1.4 `Verify Access Token Info & Scopes`**:
   - Inspects the active token, verifies remaining TTL, and confirms that `business.manage` scope is active.

---

## 4. Sequential Execution Workflow

Run each request in the numbered order. Pre-request and test scripts handle state passing automatically:

```
[01. OAuth] -> [02. Accounts & Locations] -> [03. Customer Reviews] -> [04. AI Reply Generation] -> [05. Publish & Verify]
```

### Step 1: Discover Accounts & Locations
- **`2.1 List Accessible Accounts`**:
  - Endpoint: `GET https://mybusinessaccountmanagement.googleapis.com/v1/accounts`
  - Automatically parses the first accessible account ID and saves it to `{{account_id}}`.
- **`2.2 List Accessible Locations (Storefronts)`**:
  - Endpoint: `GET https://mybusinessbusinessinformation.googleapis.com/v1/accounts/{{account_id}}/locations`
  - Saves the first location ID to `{{location_id}}` and business name to `{{business_name}}`.
- **`2.3 Get Specific Location Details`**:
  - Verifies location address, phone number, and hours.

### Step 2: Fetch Reviews & Detect Unanswered Feedback
- **`3.1 Fetch Customer Reviews (Page 1)`**:
  - Endpoint: `GET https://mybusiness.googleapis.com/v4/accounts/{{account_id}}/locations/{{location_id}}/reviews?pageSize=50`
  - Retrieves real reviews and saves `reviews_next_page_token` if more pages exist.
- **`3.2 Fetch Next Page of Reviews (Pagination)`**:
  - Runs with `pageToken={{reviews_next_page_token}}` to traverse all historical review batches.
- **`3.3 Detect Unanswered Reviews & Extract Target Details`**:
  - Scans retrieved reviews for any item where `reviewReply` is missing or empty.
  - Automatically extracts and stages:
    - `review_id`
    - `reviewer_name`
    - `review_rating`
    - `review_comment`
    - `has_unanswered_review = true`

### Step 3: Generate AI Reply & Human Review Checkpoint
- **`4.1 Generate AI Review Reply (Google Gemini)`**:
  - Endpoint: `POST https://generativelanguage.googleapis.com/v1beta/models/{{gemini_model}}:generateContent?key={{gemini_api_key}}`
  - Model: `gemini-3.5-flash-lite` (or `gemini-1.5-flash`).
  - Directly crafts a 2–4 sentence empathetic, polite reply tailored to the star rating and customer comment.
  - Saves generated response to `{{reply_text}}`.
- **`4.2 Preview & Stage Reply (Human Review Step)`**:
  - Prints the staged review details and generated reply to Postman Console.
  - **Human Checkpoint**: You can inspect or manually edit `{{reply_text}}` in the Environment before publishing.

### Step 4: Live Publishing & Verification
- **`5.1 Publish Approved Reply to Google`**:
  - Endpoint: `PUT https://mybusiness.googleapis.com/v4/accounts/{{account_id}}/locations/{{location_id}}/reviews/{{review_id}}/reply`
  - Body: `{"comment": "{{reply_text}}"}`
  - Includes a safety guard: fails fast if `review_id` or `reply_text` is empty.
  - Returns HTTP 200 with `comment` and `updateTime`.
- **`5.2 Verify Published Reply on Google`**:
  - Endpoint: `GET https://mybusiness.googleapis.com/v4/accounts/{{account_id}}/locations/{{location_id}}/reviews/{{review_id}}`
  - Asserts that `res.reviewReply.comment` matches `reply_text` directly on Google servers.
- **`5.3 (Optional) Delete Reply for Testing`**:
  - Endpoint: `DELETE https://mybusiness.googleapis.com/v4/accounts/{{account_id}}/locations/{{location_id}}/reviews/{{review_id}}/reply`
  - Reverts the review back to unanswered state for iterative testing.

### Step 5: Performance Analytics
- **`6.1 Fetch Multi-Daily Metrics Time Series`**:
  - Endpoint: `GET https://businessprofileperformance.googleapis.com/v1/locations/{{location_id}}:fetchMultiDailyMetricsTimeSeries`
  - Pulls desktop impressions, mobile impressions, call clicks, and website clicks.

---

## 5. Honest Automation Analysis: Postman Runner vs Monitors

Can this entire AI review automation run continuously using Postman alone? Here is the complete technical truth:

| Capability | Postman Collection Runner (Desktop) | Postman Cloud Monitors | Standalone Background Worker (Cron/Service) |
|---|---|---|---|
| **Token Refresh (`grant_type=refresh_token`)** | ✅ Fully supported via script | ✅ Supported via script | ✅ Supported |
| **Initial Browser OAuth Consent** | ⚠️ Requires manual human click in browser | ❌ Cannot open browser | ⚠️ Requires initial browser consent |
| **Fetch Reviews & Pagination** | ✅ Fully supported | ✅ Fully supported | ✅ Fully supported |
| **Gemini AI Reply Generation** | ✅ Fully supported | ✅ Fully supported | ✅ Fully supported |
| **Human Approval Before Publishing** | ✅ Staged checkpoint in Runner | ❌ Headless (publishes immediately or halts) | ✅ Supported via queue/UI |
| **Continuous Unattended Execution** | ⚠️ Runs only when Postman is open or via Newman CLI | ⚠️ Subject to monitor limits & refresh token TTL | ✅ Runs 24/7 indefinitely |
| **Refresh Token Lifetime in "Testing" Mode** | 7 Days (Google revokes testing refresh tokens weekly) | 7 Days (fails after day 7 until re-authorized) | 7 Days (unless App Verification is completed) |

### Key Takeaways:
1. **Interactive / Semi-Automated**: Postman Collection Runner is ideal for batch processing reviews, generating AI replies, reviewing them in console, and publishing with one click.
2. **Fully Continuous Cloud Automation**: Postman Monitors can poll on a schedule (e.g. hourly) using `google_refresh_token` to fetch reviews and publish replies. However:
   - While the Google OAuth Consent screen is in **"Testing"** mode, Google automatically invalidates refresh tokens **after 7 days**. Every 7 days, a developer must re-authorize in a browser.
   - For true continuous 24/7 background execution without human intervention, the app must either be published in Google Cloud Console or run with a persistent cron/worker.

---

## 6. Complete Error Troubleshooting Matrix

| HTTP Status | Error String / Reason | Exact Cause | Resolution |
|---|---|---|---|
| **400** | `redirect_uri_mismatch` | Redirect URI sent in request does not match Google Cloud Console. | Add `https://oauth.pstmn.io/v1/callback` and `https://oauth.pstmn.io/v1/browser-callback` to Authorized redirect URIs in Google Cloud Console. |
| **400** | `invalid_grant: Malformed auth code` | The code was pasted with extra characters, expired, or was already used. | Auth codes expire in minutes and can only be used once. Re-run Request 1.1 to get a new code and run 1.2 immediately. |
| **401** | `invalid_token` / `UNAUTHENTICATED` | The access token expired (TTL = 3600 seconds). | Run Request **`1.3 Refresh Expired Access Token`** or click "Get New Access Token" in Postman. |
| **403** | `access_denied: WhatsApp SaaS has not completed the Google verification process` | OAuth Consent Screen is in "Testing" mode and the user is not in the Test Users list. | Go to Google Cloud Console > OAuth Consent Screen > Test Users > Add your email. |
| **403** | `SERVICE_DISABLED` / `Google My Business API has not been used...` | The API is not enabled in your Google Cloud Project. | Visit the URL provided in the error message and click **ENABLE**. |
| **403** | `PERMISSION_DENIED` / `The caller does not have permission` | (A) Account is not an owner/manager of the location, or (B) GBP API v4 access approval has not been granted to the Cloud Project. | Ensure your authenticated Google account is listed as Owner/Manager in Google Business Profile. For v4 Reviews API, submit Google's GBP API access request if required for project. |
| **404** | `NOT_FOUND` | `account_id` or `location_id` does not exist or has a leading prefix. | Ensure IDs do not have `accounts/` or `locations/` prefixes. Run Request 2.1 and 2.2 to populate IDs automatically. |
| **429** | `RESOURCE_EXHAUSTED` | Gemini API rate limit or Google API quota reached. | Wait 60 seconds; check Gemini API quota in Google AI Studio. |

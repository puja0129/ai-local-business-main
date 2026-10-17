const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');

const CLIENT_ID = '882139773138-9tgq2ejbomor5i5rv3alvl40d0jjbor4.apps.googleusercontent.com';
const CLIENT_SECRET = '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';
const REDIRECT_URI = 'http://localhost:3000/api/auth/callback/google';
const PORT = 3000;
const SCOPES = 'openid email profile https://www.googleapis.com/auth/business.manage';

const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${CLIENT_ID}&redirect_uri=${encodeURIComponent(REDIRECT_URI)}&response_type=code&scope=${encodeURIComponent(SCOPES)}&access_type=offline&prompt=consent`;

console.log('================================================================');
console.log('🚀 ANTIGRAVITY GOOGLE OAUTH & BUSINESS PROFILE LIVE CONNECTOR');
console.log('================================================================');
console.log('\nStarting local callback listener on port 3000...');

const server = http.createServer(async (req, res) => {
  const reqUrl = new URL(req.url, `http://localhost:${PORT}`);
  
  if (reqUrl.pathname === '/api/auth/callback/google') {
    const code = reqUrl.searchParams.get('code');
    const error = reqUrl.searchParams.get('error');

    if (error) {
      console.error('\n❌ Google OAuth Returned Error:', error);
      if (error === 'access_denied') {
        console.error('👉 Cause: OAuth Consent Screen is in "Testing" mode and this Google account is not added to "Test Users" in Google Cloud Console.');
      }
      res.writeHead(400, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(`
        <div style="font-family:sans-serif;padding:40px;text-align:center;">
          <h2 style="color:#d93025;">❌ Google OAuth Error: ${error}</h2>
          <p>Please make sure your Google account email is added to <b>Test Users</b> in the Google Cloud Console OAuth Consent Screen.</p>
        </div>
      `);
      return;
    }

    if (!code) {
      res.writeHead(400, { 'Content-Type': 'text/plain' });
      res.end('Missing code parameter.');
      return;
    }

    console.log('\n✅ Received Authorization Code from Google redirect!');
    console.log('Code:', code.substring(0, 15) + '...');
    console.log('Exchanging code for Access & Refresh Tokens...');

    try {
      const tokens = await exchangeCodeForTokens(code);
      console.log('✅ Tokens successfully received from Google!');
      console.log('Access Token (first 25 chars):', tokens.access_token.substring(0, 25) + '...');
      if (tokens.refresh_token) {
        console.log('Refresh Token (first 20 chars):', tokens.refresh_token.substring(0, 20) + '...');
      }

      // Update Postman Environment file
      updatePostmanEnv(tokens.access_token, tokens.refresh_token);

      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(`
        <div style="font-family:sans-serif;padding:40px;text-align:center;background:#f8f9fa;">
          <div style="max-width:550px;margin:0 auto;background:white;padding:30px;border-radius:12px;box-shadow:0 4px 12px rgba(0,0,0,0.1);">
            <h2 style="color:#1e8e3e;margin-top:0;">✅ Google OAuth Authentication Successful!</h2>
            <p style="color:#3c4043;font-size:15px;">Google Business Profile access granted. Your access token and refresh token have been saved to your Postman environment.</p>
            <div style="background:#e8f0fe;color:#1967d2;padding:12px;border-radius:8px;font-size:13px;margin:20px 0;">
              Antigravity is now testing the live Google Business Profile APIs...
            </div>
            <p style="color:#70757a;font-size:13px;">You can close this browser tab and return to Antigravity IDE.</p>
          </div>
        </div>
      `);

      // Now immediately test real Google Business Profile APIs
      console.log('\n================================================================');
      console.log('🔍 FETCHING LIVE GOOGLE BUSINESS PROFILE DATA');
      console.log('================================================================');
      
      await runGbpDiagnostic(tokens.access_token);

    } catch (err) {
      console.error('\n❌ Token exchange or API failed:', err.message);
      res.writeHead(500, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(`<div style="font-family:sans-serif;padding:30px;"><h2>Exchange Failed</h2><pre>${err.message}</pre></div>`);
    }
  } else {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Not Found');
  }
});

server.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
  console.log('\n👉 OPENING GOOGLE LOGIN IN YOUR BROWSER NOW...');
  console.log('If browser did not open automatically, copy and paste this URL into your browser:\n');
  console.log(authUrl);
  console.log('\n----------------------------------------------------------------');

  // Auto-launch default browser on Windows
  exec(`start "" "${authUrl}"`, (err) => {
    if (err) {
      console.log('(Could not auto-launch browser, please click the link above)');
    }
  });
});

function exchangeCodeForTokens(code) {
  return new Promise((resolve, reject) => {
    const postData = new URLSearchParams({
      code: code,
      client_id: CLIENT_ID,
      client_secret: CLIENT_SECRET,
      redirect_uri: REDIRECT_URI,
      grant_type: 'authorization_code'
    }).toString();

    const req = https.request('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Content-Length': Buffer.byteLength(postData)
      }
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          if (res.statusCode >= 200 && res.statusCode < 300) {
            resolve(parsed);
          } else {
            reject(new Error(`Google Token API error (${res.statusCode}): ${parsed.error_description || parsed.error || data}`));
          }
        } catch (e) {
          reject(new Error(`Failed to parse token response: ${data}`));
        }
      });
    });

    req.on('error', reject);
    req.write(postData);
    req.end();
  });
}

function updatePostmanEnv(accessToken, refreshToken) {
  const envPath = path.resolve(__dirname, '../postman/Google_Business_Profile_AI_Automation.local.postman_environment.json');
  if (fs.existsSync(envPath)) {
    try {
      const env = JSON.parse(fs.readFileSync(envPath, 'utf8'));
      for (const item of env.values) {
        if (item.key === 'google_access_token') item.value = accessToken;
        if (item.key === 'google_refresh_token' && refreshToken) item.value = refreshToken;
      }
      fs.writeFileSync(envPath, JSON.stringify(env, null, 2), 'utf8');
      console.log('💾 Updated Postman environment file:', envPath);
    } catch (e) {
      console.warn('Could not update Postman env file:', e.message);
    }
  }
}

async function runGbpDiagnostic(accessToken) {
  try {
    // 1. Fetch Accounts
    console.log('\n[API 1/4] Calling mybusinessaccountmanagement.googleapis.com/v1/accounts...');
    const accountsRes = await makeGoogleGet('https://mybusinessaccountmanagement.googleapis.com/v1/accounts', accessToken);
    console.log('HTTP Status:', accountsRes.status);
    console.log('Accounts Response:', JSON.stringify(accountsRes.data, null, 2));

    const accounts = accountsRes.data.accounts || [];
    if (accounts.length === 0) {
      console.warn('⚠️ No Business Accounts found under this Google user account.');
      return;
    }

    const accountId = accounts[0].name.replace(/^accounts\//, '');
    console.log(`\n✅ Account found: ${accounts[0].accountName || accounts[0].name} (ID: ${accountId})`);

    // 2. Fetch Locations
    console.log(`\n[API 2/4] Calling mybusinessbusinessinformation.googleapis.com/v1/accounts/${accountId}/locations...`);
    const locRes = await makeGoogleGet(`https://mybusinessbusinessinformation.googleapis.com/v1/accounts/${accountId}/locations?readMask=name,title,storefrontAddress,websiteUri,phoneNumbers&pageSize=10`, accessToken);
    console.log('HTTP Status:', locRes.status);
    console.log('Locations Response:', JSON.stringify(locRes.data, null, 2));

    const locations = locRes.data.locations || [];
    if (locations.length === 0) {
      console.warn(`⚠️ No Locations found under account ${accountId}.`);
      return;
    }

    const locationId = locations[0].name.replace(/^locations\//, '');
    const businessName = locations[0].title || 'My Business';
    console.log(`\n✅ Location found: "${businessName}" (ID: ${locationId})`);

    // 3. Fetch Reviews
    console.log(`\n[API 3/4] Calling mybusiness.googleapis.com/v4/accounts/${accountId}/locations/${locationId}/reviews...`);
    const revRes = await makeGoogleGet(`https://mybusiness.googleapis.com/v4/accounts/${accountId}/locations/${locationId}/reviews?pageSize=10`, accessToken);
    console.log('HTTP Status:', revRes.status);
    console.log('Reviews Response:', JSON.stringify(revRes.data, null, 2));

    const reviews = revRes.data.reviews || [];
    console.log(`\n✅ Reviews retrieved: ${reviews.length} reviews.`);

    // 4. Update Postman environment with real IDs
    const envPath = path.resolve(__dirname, '../postman/Google_Business_Profile_AI_Automation.local.postman_environment.json');
    if (fs.existsSync(envPath)) {
      const env = JSON.parse(fs.readFileSync(envPath, 'utf8'));
      for (const item of env.values) {
        if (item.key === 'account_id') item.value = accountId;
        if (item.key === 'location_id') item.value = locationId;
        if (item.key === 'business_name') item.value = businessName;
      }
      fs.writeFileSync(envPath, JSON.stringify(env, null, 2), 'utf8');
      console.log('💾 Stored real account_id and location_id in Postman environment!');
    }

  } catch (err) {
    console.error('\n❌ Diagnostic Error:', err.message);
  }
}

function makeGoogleGet(url, token) {
  return new Promise((resolve, reject) => {
    const u = new URL(url);
    const req = https.request({
      hostname: u.hostname,
      path: u.pathname + u.search,
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/json'
      }
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          resolve({ status: res.statusCode, data: parsed });
        } catch (e) {
          resolve({ status: res.statusCode, data });
        }
      });
    });
    req.on('error', reject);
    req.end();
  });
}

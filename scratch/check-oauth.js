const https = require('https');

async function check() {
  const cookieJar = [];

  function fetchUrl(url, options = {}) {
    return new Promise((resolve, reject) => {
      const u = new URL(url);
      const reqOptions = {
        hostname: u.hostname,
        path: u.pathname + u.search,
        method: options.method || 'GET',
        headers: {
          ...(options.headers || {}),
        }
      };

      if (cookieJar.length > 0) {
        reqOptions.headers['Cookie'] = cookieJar.join('; ');
      }

      const req = https.request(reqOptions, (res) => {
        if (res.headers['set-cookie']) {
          res.headers['set-cookie'].forEach(c => {
            const raw = c.split(';')[0];
            cookieJar.push(raw);
          });
        }
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: data }));
      });
      req.on('error', reject);
      if (options.body) req.write(options.body);
      req.end();
    });
  }

  const csrfRes = await fetchUrl('https://ai-local-business-main-dusky.vercel.app/api/auth/csrf');
  const csrfToken = JSON.parse(csrfRes.body).csrfToken;
  console.log('CSRF Token:', csrfToken);

  const body = 'csrfToken=' + encodeURIComponent(csrfToken);
  const signinRes = await fetchUrl('https://ai-local-business-main-dusky.vercel.app/api/auth/signin/google', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      'Content-Length': Buffer.byteLength(body)
    },
    body: body
  });

  console.log('Signin Status:', signinRes.status);
  console.log('Signin Location:', signinRes.headers.location);

  if (signinRes.headers.location) {
    const googleAuthUrl = new URL(signinRes.headers.location);
    console.log('\n--- EXACT PARAMS SENT TO GOOGLE ---');
    console.log('client_id:', googleAuthUrl.searchParams.get('client_id'));
    console.log('redirect_uri:', googleAuthUrl.searchParams.get('redirect_uri'));
    console.log('scope:', googleAuthUrl.searchParams.get('scope'));
  }
}

check().catch(console.error);

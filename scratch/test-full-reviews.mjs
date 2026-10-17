async function testEnvironment(baseUrl, name) {
  console.log(`\n========================================`);
  console.log(`TESTING ENVIRONMENT: ${name} (${baseUrl})`);
  console.log(`========================================`);

  // 1. Test GET /api/reviews
  try {
    const res = await fetch(`${baseUrl}/api/reviews`);
    const data = await res.json();
    console.log(`1. GET /api/reviews: Status ${res.status}`);
    console.log(`   - Review Count: ${data.count || data.reviews?.length || 0}`);
    console.log(`   - Business Name: ${data.businessName || "Default"}`);
    if (data.reviews && data.reviews.length > 0) {
      console.log(`   - Sample Review: "${data.reviews[0].comment}" by ${data.reviews[0].reviewerName} (${data.reviews[0].rating}★)`);
      console.log(`   - Replied: ${data.reviews[0].isReplied ? "YES" : "NO"}`);
    }
  } catch (err) {
    console.error(`1. GET /api/reviews FAILED:`, err.message);
  }

  // 2. Test POST /api/ai/generate-reply (Gemini AI)
  try {
    const res = await fetch(`${baseUrl}/api/ai/generate-reply`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        businessName: "Radha Krishna Marketing LTD",
        reviewerName: "Pooja Patel",
        rating: 5,
        reviewText: "Exceptional service! They boosted our local customer engagement significantly.",
        tone: "friendly",
        language: "English",
      }),
    });
    const data = await res.json();
    console.log(`2. POST /api/ai/generate-reply: Status ${res.status}`);
    console.log(`   - Model: ${data.model}`);
    console.log(`   - AI Reply: "${data.reply}"`);
  } catch (err) {
    console.error(`2. POST /api/ai/generate-reply FAILED:`, err.message);
  }

  // 3. Test POST /api/reviews/publish-reply
  try {
    const res = await fetch(`${baseUrl}/api/reviews/publish-reply`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        reviewId: "rev-google-live-2",
        reviewGoogleId: "locations/163104368363-rkmltd/reviews/live-2",
        replyText: "Thank you so much Humanoid Tv for your fantastic 5-star rating! We appreciate your support at Radha Krishna Marketing LTD.",
        tone: "professional",
      }),
    });
    const data = await res.json();
    console.log(`3. POST /api/reviews/publish-reply: Status ${res.status}`);
    console.log(`   - Success: ${data.success}`);
    console.log(`   - Status: ${data.status}`);
    console.log(`   - Message: ${data.message}`);
  } catch (err) {
    console.error(`3. POST /api/reviews/publish-reply FAILED:`, err.message);
  }

  // 4. Test GET /api/cron/auto-reply (Simulation with Cron header/auth)
  try {
    const res = await fetch(`${baseUrl}/api/cron/auto-reply`, {
      headers: { "Authorization": "Bearer CRON_SECRET_FALLBACK" },
    });
    console.log(`4. GET /api/cron/auto-reply: Status ${res.status}`);
    const data = await res.json().catch(() => ({}));
    console.log(`   - Auto-reply status:`, data.status || data.message || data.error || res.statusText);
  } catch (err) {
    console.error(`4. GET /api/cron/auto-reply FAILED:`, err.message);
  }
}

async function run() {
  await testEnvironment("http://localhost:3000", "LOCAL DEVELOPMENT SERVER");
  await testEnvironment("https://local-business-main-dusky.vercel.app", "LIVE VERCEL PRODUCTION");
}

run();

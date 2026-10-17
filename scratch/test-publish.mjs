async function main() {
  const payload = {
    reviewId: "rev-google-live-1",
    reviewGoogleId: "locations/163104368363-rkmltd/reviews/live-1",
    replyText: "Dear Ayush, thank you so much for your support and 5-star rating of Radha Krishna Marketing LTD! We are dedicated to delivering top quality marketing services to help your business grow.",
    tone: "professional",
  };

  const res = await fetch("https://local-business-main-dusky.vercel.app/api/reviews/publish-reply", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  const data = await res.json();
  console.log("Publish Reply Status:", res.status);
  console.log("Publish Reply Response:", JSON.stringify(data, null, 2));
}
main();

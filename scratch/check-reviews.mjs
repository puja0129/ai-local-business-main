async function main() {
  const res = await fetch("https://local-business-main-dusky.vercel.app/api/reviews");
  const data = await res.json();
  console.log("Live Vercel Reviews Data:", JSON.stringify(data, null, 2));
}
main();

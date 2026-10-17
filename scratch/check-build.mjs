async function main() {
  const res = await fetch('https://local-business-main-dusky.vercel.app/login');
  console.log('Status:', res.status);
  console.log('Vercel headers:');
  for (const [k, v] of res.headers.entries()) {
    if (k.toLowerCase().includes('vercel') || k.toLowerCase().includes('x-')) {
      console.log(`  ${k}: ${v}`);
    }
  }
  const text = await res.text();
  const buildMatch = text.match(/buildId[\"']?\s*:\s*[\"']([^\"']+)[\"']/i) || text.match(/\/_next\/static\/([^\/]+)\/_buildManifest\.js/);
  console.log('Build info:', buildMatch ? buildMatch[1] : 'none');
}
main();

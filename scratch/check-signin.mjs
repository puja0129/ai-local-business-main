async function main() {
  const csrfRes = await fetch('https://local-business-main-dusky.vercel.app/api/auth/csrf');
  const cookie = csrfRes.headers.get('set-cookie');
  const csrfData = await csrfRes.json();
  console.log('CSRF data:', csrfData);
  console.log('Cookie:', cookie);

  const signinRes = await fetch('https://local-business-main-dusky.vercel.app/api/auth/signin/google', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      'Cookie': cookie || '',
    },
    body: new URLSearchParams({
      csrfToken: csrfData.csrfToken,
      callbackUrl: 'https://local-business-main-dusky.vercel.app/dashboard',
    }),
    redirect: 'manual',
  });

  console.log('Signin status:', signinRes.status);
  console.log('Signin location:', signinRes.headers.get('location'));
}
main();

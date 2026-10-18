async function main() {
  const csrfRes = await fetch("http://localhost:3000/api/auth/csrf");
  const cookie = csrfRes.headers.get("set-cookie");
  const csrfData = await csrfRes.json();
  console.log("Local CSRF Token:", csrfData.csrfToken);

  const signinRes = await fetch("http://localhost:3000/api/auth/signin/google", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      "Cookie": cookie || "",
    },
    body: new URLSearchParams({
      csrfToken: csrfData.csrfToken,
      callbackUrl: "http://localhost:3000/dashboard",
    }),
    redirect: "manual",
  });

  console.log("Local Signin Status:", signinRes.status);
  const location = signinRes.headers.get("location");
  console.log("Local Signin Redirect Location:", location);

  if (location && location.includes("accounts.google.com")) {
    const url = new URL(location);
    console.log("\n--- GOOGLE OAUTH PARAMETERS (LOCAL) ---");
    console.log("Client ID:", url.searchParams.get("client_id"));
    console.log("Redirect URI:", url.searchParams.get("redirect_uri"));
    console.log("Scope:", url.searchParams.get("scope"));
    console.log("Access Type:", url.searchParams.get("access_type"));
    console.log("Prompt:", url.searchParams.get("prompt"));
  }
}

main();

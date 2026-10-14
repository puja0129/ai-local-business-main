import NextAuth from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import CredentialsProvider from "next-auth/providers/credentials";

const googleClientId =
  process.env.AUTH_GOOGLE_ID || process.env.GOOGLE_CLIENT_ID || "";
const googleClientSecret =
  process.env.AUTH_GOOGLE_SECRET || process.env.GOOGLE_CLIENT_SECRET || "";

async function refreshGoogleAccessToken(token: any) {
  try {
    if (!token.refreshToken) return token;

    const response = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: googleClientId,
        client_secret: googleClientSecret,
        grant_type: "refresh_token",
        refresh_token: token.refreshToken,
      }),
    });

    const refreshedTokens = await response.json();
    if (!response.ok) {
      console.warn("[Auth] Token refresh notice:", refreshedTokens);
      return token;
    }

    return {
      ...token,
      accessToken: refreshedTokens.access_token,
      expiresAt: Math.floor(Date.now() / 1000) + (refreshedTokens.expires_in || 3600),
      refreshToken: refreshedTokens.refresh_token ?? token.refreshToken,
    };
  } catch (error) {
    console.warn("[Auth] Token refresh error:", error);
    return token;
  }
}

export const { handlers, signIn, signOut, auth } = NextAuth({
  trustHost: true,
  providers: [
    GoogleProvider({
      clientId: googleClientId,
      clientSecret: googleClientSecret,
      authorization: {
        params: {
          access_type: "offline",
          prompt: "consent",
          scope:
            process.env.GOOGLE_OAUTH_SCOPES ||
            (process.env.GOOGLE_REQUEST_GBP_SCOPE === "true"
              ? [
                  "openid",
                  "email",
                  "profile",
                  "https://www.googleapis.com/auth/business.manage",
                ].join(" ")
              : ["openid", "email", "profile"].join(" ")),
        },
      },
    }),
    CredentialsProvider({
      name: "Business Account",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const email = (credentials?.email as string)?.trim() || "user@business.com";
        const name = email.split("@")[0].replace(/[._-]/g, " ");

        return {
          id: email,
          name: name.charAt(0).toUpperCase() + name.slice(1),
          email,
          image: null,
        };
      },
    }),
  ],
  secret: process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET || "ai-local-business-dev-secret-key-1234567890",
  session: { strategy: "jwt" },
  callbacks: {
    async jwt({ token, account, user }) {
      if (account) {
        token.accessToken = account.access_token;
        token.refreshToken = account.refresh_token;
        token.expiresAt = account.expires_at;
      }
      if (user) {
        token.user = user;
        token.name = user.name;
        token.email = user.email;
        token.picture = user.image;
      }

      // If token is still valid (with 60-second buffer), return it
      if (token.expiresAt && Date.now() < (token.expiresAt as number) * 1000 - 60000) {
        return token;
      }

      // If token expired, refresh using Google OAuth refresh token
      if (token.refreshToken) {
        return await refreshGoogleAccessToken(token);
      }

      return token;
    },
    async session({ session, token }) {
      session.accessToken = token.accessToken as string | undefined;
      (session as any).refreshToken = token.refreshToken as string | undefined;
      (session as any).expiresAt = token.expiresAt as number | undefined;
      if (session.user) {
        if (token.sub) session.user.id = token.sub;
        if (token.name) session.user.name = token.name as string;
        if (token.email) session.user.email = token.email as string;
        if (token.picture) session.user.image = token.picture as string;
      }
      return session;
    },
  },
  pages: {
    signIn: "/login",
    error: "/login",
  },
});

// Type augmentation for next-auth session
declare module "next-auth" {
  interface Session {
    accessToken?: string;
  }
}

// Check if Google OAuth is configured
export function isGoogleOAuthConfigured(): boolean {
  const id = process.env.AUTH_GOOGLE_ID || process.env.GOOGLE_CLIENT_ID;
  const secret =
    process.env.AUTH_GOOGLE_SECRET || process.env.GOOGLE_CLIENT_SECRET;
  return !!(id && secret && id.trim() !== "" && secret.trim() !== "");
}

import NextAuth from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import CredentialsProvider from "next-auth/providers/credentials";
import { saveUserCredentials, getUserCredentials, syncWithGBP } from "./business-store";

// Ensure canonical Vercel URL is used for OAuth redirect_uri
if (process.env.NODE_ENV === "production" || process.env.VERCEL) {
  process.env.NEXTAUTH_URL = "https://local-business-main-dusky.vercel.app";
  process.env.AUTH_URL = "https://local-business-main-dusky.vercel.app";
} else {
  if (process.env.NEXTAUTH_URL && process.env.NEXTAUTH_URL.includes("ai-local-business-main-dusky")) {
    process.env.NEXTAUTH_URL = process.env.NEXTAUTH_URL.replace("ai-local-business-main-dusky", "local-business-main-dusky");
  }
  if (process.env.AUTH_URL && process.env.AUTH_URL.includes("ai-local-business-main-dusky")) {
    process.env.AUTH_URL = process.env.AUTH_URL.replace("ai-local-business-main-dusky", "local-business-main-dusky");
  }
}

if (!process.env.AUTH_SECRET) {
  process.env.AUTH_SECRET = process.env.NEXTAUTH_SECRET || "ai-local-business-dev-secret-key-1234567890";
}
if (!process.env.NEXTAUTH_SECRET) {
  process.env.NEXTAUTH_SECRET = process.env.AUTH_SECRET;
}

const googleClientId =
  process.env.AUTH_GOOGLE_ID ||
  process.env.GOOGLE_CLIENT_ID ||
  "163104368363-5vkudqf2c8gn7md0a2m72gssa5h25p07.apps.googleusercontent.com";

const googleClientSecret =
  process.env.AUTH_GOOGLE_SECRET ||
  process.env.GOOGLE_CLIENT_SECRET ||
  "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";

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

    const newExpiresAt = Math.floor(Date.now() / 1000) + (refreshedTokens.expires_in || 3600);
    const newRefreshToken = refreshedTokens.refresh_token ?? token.refreshToken;

    // Persist encrypted token update to backend store
    if (token.email) {
      saveUserCredentials(token.email, {
        accessToken: refreshedTokens.access_token,
        refreshToken: newRefreshToken,
        expiresAt: newExpiresAt,
      });
    }

    return {
      ...token,
      accessToken: refreshedTokens.access_token,
      expiresAt: newExpiresAt,
      refreshToken: newRefreshToken,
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
          prompt: "select_account",
          scope:
            process.env.GOOGLE_REQUEST_GBP_SCOPE === "true"
              ? "openid email profile https://www.googleapis.com/auth/business.manage"
              : "openid email profile",
          redirect_uri:
            process.env.GOOGLE_REDIRECT_URI ||
            (process.env.NODE_ENV === "production" || process.env.VERCEL
              ? "https://local-business-main-dusky.vercel.app/api/auth/callback/google"
              : "http://localhost:3000/api/auth/callback/google"),
        },
      },
      checks: ["state"],
    }),
    CredentialsProvider({
      name: "Business Account",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const email = (credentials?.email as string)?.trim();
        if (!email) return null;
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
      const email = (user?.email || token.email) as string | undefined;

      if (account) {
        token.accessToken = account.access_token;
        token.expiresAt = account.expires_at;

        if (account.refresh_token) {
          token.refreshToken = account.refresh_token;
        } else if (email) {
          // If Google didn't return a refresh_token on re-auth, restore from secure store
          const existing = getUserCredentials(email);
          if (existing?.refreshToken) {
            token.refreshToken = existing.refreshToken;
          }
        }

        // Save encrypted credentials to secure backend storage and trigger discovery
        if (email && account.access_token) {
          saveUserCredentials(email, {
            accessToken: account.access_token,
            refreshToken: token.refreshToken as string | undefined,
            expiresAt: account.expires_at,
            scope: account.scope,
          });

          // Proactively discover accounts and locations on login
          syncWithGBP(account.access_token, email, (user?.name || token.name) as string | undefined).catch(
            (err) => {
              console.warn("[Auth] Proactive GBP discovery on login notice:", err?.message || err);
            }
          );
        }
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
      (session as any).expiresAt = token.expiresAt as number | undefined;

      // Security requirement: NEVER expose refreshToken to frontend session object!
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

import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { getFreePlanId } from "@/lib/auth/plans";
import { createSession } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";

const GOOGLE_STATE_COOKIE = "claimpilot_google_oauth_state";

type GoogleTokenResponse = {
  access_token?: string;
  error?: string;
  error_description?: string;
};

type GoogleUserInfo = {
  email?: string;
  email_verified?: boolean;
  name?: string;
  picture?: string;
};

export async function GET(request: NextRequest) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const appUrl = getAppUrl(request);

  if (!clientId || !clientSecret) {
    return redirectWithError(appUrl, "google-not-configured");
  }

  const url = new URL(request.url);
  const code = url.searchParams.get("code");

  if (!code) {
    return startGoogleOAuth(appUrl, clientId);
  }

  const cookieStore = await cookies();
  const expectedState = cookieStore.get(GOOGLE_STATE_COOKIE)?.value;
  const receivedState = url.searchParams.get("state");

  if (!expectedState || expectedState !== receivedState) {
    return redirectWithError(appUrl, "google-state-invalid");
  }

  cookieStore.delete(GOOGLE_STATE_COOKIE);

  try {
    const token = await exchangeCodeForToken({
      code,
      clientId,
      clientSecret,
      redirectUri: googleRedirectUri(appUrl)
    });

    if (!token.access_token) {
      return redirectWithError(appUrl, token.error_description ?? token.error ?? "google-token-failed");
    }

    const googleUser = await fetchGoogleUser(token.access_token);

    if (!googleUser.email || googleUser.email_verified === false) {
      return redirectWithError(appUrl, "google-email-not-verified");
    }

    const user = await upsertGoogleUser(googleUser);
    await createSession(user.id);

    return NextResponse.redirect(new URL("/dashboard", appUrl));
  } catch {
    return redirectWithError(appUrl, "google-sign-in-failed");
  }
}

async function startGoogleOAuth(appUrl: string, clientId: string) {
  const state = randomBytes(24).toString("base64url");
  const cookieStore = await cookies();

  cookieStore.set(GOOGLE_STATE_COOKIE, state, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/api/auth/oauth/google",
    maxAge: 10 * 60
  });

  const authUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  authUrl.searchParams.set("client_id", clientId);
  authUrl.searchParams.set("redirect_uri", googleRedirectUri(appUrl));
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("scope", "openid email profile");
  authUrl.searchParams.set("state", state);
  authUrl.searchParams.set("prompt", "select_account");

  return NextResponse.redirect(authUrl);
}

async function exchangeCodeForToken({
  code,
  clientId,
  clientSecret,
  redirectUri
}: {
  code: string;
  clientId: string;
  clientSecret: string;
  redirectUri: string;
}) {
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
      grant_type: "authorization_code"
    })
  });

  return (await response.json()) as GoogleTokenResponse;
}

async function fetchGoogleUser(accessToken: string) {
  const response = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
    headers: {
      Authorization: `Bearer ${accessToken}`
    }
  });

  if (!response.ok) {
    throw new Error("Google userinfo request failed.");
  }

  return (await response.json()) as GoogleUserInfo;
}

async function upsertGoogleUser(googleUser: GoogleUserInfo) {
  const email = googleUser.email!.toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email } });

  if (existing) {
    return prisma.user.update({
      where: { id: existing.id },
      data: {
        name: googleUser.name ?? existing.name,
        image: googleUser.picture ?? existing.image,
        emailVerified: new Date()
      }
    });
  }

  const planId = await getFreePlanId();
  return prisma.user.create({
    data: {
      name: googleUser.name ?? email.split("@")[0],
      email,
      image: googleUser.picture,
      emailVerified: new Date(),
      planId
    }
  });
}

function getAppUrl(request: NextRequest) {
  return (process.env.NEXT_PUBLIC_APP_URL ?? request.nextUrl.origin).replace(/\/$/, "");
}

function googleRedirectUri(appUrl: string) {
  return `${appUrl}/api/auth/oauth/google`;
}

function redirectWithError(appUrl: string, error: string) {
  const redirectUrl = new URL("/sign-in", appUrl);
  redirectUrl.searchParams.set("error", error);
  return NextResponse.redirect(redirectUrl);
}

import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth/session";

export async function getCurrentUser() {
  return getSessionUser();
}

export async function requireCurrentUser() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/sign-in");
  }

  return user;
}

export async function requireApiUser() {
  const user = await getCurrentUser();

  if (!user) {
    return {
      user: null,
      response: NextResponse.json({ error: "Sign in required." }, { status: 401 })
    };
  }

  return { user, response: null };
}

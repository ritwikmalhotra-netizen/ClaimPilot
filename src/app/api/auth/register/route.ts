import { NextResponse } from "next/server";
import { hashPassword } from "@/lib/auth/password";
import { getFreePlanId } from "@/lib/auth/plans";
import { createSession } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { signUpSchema } from "@/lib/validation/auth";

export async function POST(request: Request) {
  const body = await request.json();
  const parsed = signUpSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: "Please fix the highlighted fields.", issues: parsed.error.flatten().fieldErrors }, { status: 400 });
  }

  const email = parsed.data.email.toLowerCase();
  const existingUser = await prisma.user.findUnique({ where: { email } });

  if (existingUser) {
    return NextResponse.json({ error: "An account already exists for this email." }, { status: 409 });
  }

  const planId = await getFreePlanId();
  const user = await prisma.user.create({
    data: {
      name: parsed.data.name,
      email,
      passwordHash: await hashPassword(parsed.data.password),
      planId
    }
  });

  await createSession(user.id);

  return NextResponse.json({ ok: true });
}

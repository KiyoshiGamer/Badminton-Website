import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  createSession,
  getSessionCookieOptions,
  isValidEmail,
  isValidPassword,
  normalizeEmail,
  toUserProfile,
  verifyPassword,
} from "@/lib/auth";
import type { LoginRequest } from "@/types/auth";

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as Partial<LoginRequest> | null;
    if (!body || typeof body.email !== "string" || typeof body.password !== "string") {
      return NextResponse.json(
        { error: "Email and password are required.", code: "INVALID_INPUT" },
        { status: 400 }
      );
    }

    const email = normalizeEmail(body.email);
    const password = body.password;
    if (!isValidEmail(email) || !isValidPassword(password)) {
      return NextResponse.json(
        { error: "Enter a valid email address and password (min 6 characters).", code: "VALIDATION_ERROR" },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      return NextResponse.json(
        { error: "Invalid email or password.", code: "INVALID_CREDENTIALS" },
        { status: 401 }
      );
    }

    const { token, maxAgeSeconds } = await createSession(user.id, Boolean(body.rememberMe));
    const response = NextResponse.json(
      {
        authenticated: true,
        user: toUserProfile(user),
        redirectUrl: "/dashboard",
      },
      { status: 200 }
    );
    response.cookies.set({
      ...getSessionCookieOptions(maxAgeSeconds),
      value: token,
    });
    return response;
  } catch {
    return NextResponse.json(
      { error: "Unable to sign in right now. Please try again.", code: "SERVER_ERROR" },
      { status: 500 }
    );
  }
}

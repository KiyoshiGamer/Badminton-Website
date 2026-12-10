import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  createSession,
  getSessionCookieOptions,
  hashPassword,
  isValidEmail,
  isValidPassword,
  normalizeEmail,
  toUserProfile,
} from "@/lib/auth";
import type { RegisterRequest } from "@/types/auth";

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as Partial<RegisterRequest> | null;
    if (
      !body ||
      typeof body.name !== "string" ||
      typeof body.email !== "string" ||
      typeof body.password !== "string"
    ) {
      return NextResponse.json(
        { error: "Name, email, and password are required.", code: "INVALID_INPUT" },
        { status: 400 }
      );
    }

    const name = body.name.trim();
    const email = normalizeEmail(body.email);
    const password = body.password;

    if (!name || !isValidEmail(email) || !isValidPassword(password)) {
      return NextResponse.json(
        { error: "Provide a name, valid email, and password (min 6 characters).", code: "VALIDATION_ERROR" },
        { status: 400 }
      );
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists.", code: "EMAIL_IN_USE" },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(password);
    const user = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
      },
    });

    const { token, maxAgeSeconds } = await createSession(user.id, false);
    const response = NextResponse.json(
      {
        authenticated: true,
        user: toUserProfile(user),
        redirectUrl: "/dashboard",
      },
      { status: 201 }
    );
    response.cookies.set({
      ...getSessionCookieOptions(maxAgeSeconds),
      value: token,
    });
    return response;
  } catch {
    return NextResponse.json(
      { error: "Unable to create account right now. Please try again.", code: "SERVER_ERROR" },
      { status: 500 }
    );
  }
}

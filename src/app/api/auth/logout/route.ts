import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getSessionCookieOptions, revokeSession, SESSION_COOKIE_NAME } from "@/lib/auth";

export async function POST() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    await revokeSession(token);

    const response = NextResponse.json({ authenticated: false }, { status: 200 });
    response.cookies.set({
      ...getSessionCookieOptions(0),
      value: "",
      maxAge: 0,
    });
    return response;
  } catch {
    return NextResponse.json(
      { error: "Unable to sign out right now.", code: "SERVER_ERROR" },
      { status: 500 }
    );
  }
}

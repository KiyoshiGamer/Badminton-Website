import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getSessionUser, SESSION_COOKIE_NAME } from "@/lib/auth";

export async function GET() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    const user = await getSessionUser(token);

    if (!user) {
      return NextResponse.json(
        { authenticated: false, error: "Unauthorized", code: "UNAUTHENTICATED" },
        { status: 401 }
      );
    }

    return NextResponse.json({ authenticated: true, user }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "Unable to verify session.", code: "SERVER_ERROR" },
      { status: 500 }
    );
  }
}

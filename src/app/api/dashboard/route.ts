import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser, SESSION_COOKIE_NAME } from "@/lib/auth";

export async function GET() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    const user = await getSessionUser(token);

    if (!user) {
      return NextResponse.json(
        { error: "Unauthorized", code: "UNAUTHENTICATED" },
        { status: 401 }
      );
    }

    const bookings = await prisma.courtBooking.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        court: true,
        date: true,
        time: true,
        status: true,
      },
    });

    return NextResponse.json(
      {
        user,
        stats: {
          matchesPlayed: user.matchesPlayed,
          winRate: user.winRate,
          ladderRank: user.ladderRank != null ? `#${user.ladderRank}` : "—",
          upcomingCount: bookings.length,
        },
        bookings,
      },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to load dashboard data.", code: "SERVER_ERROR" },
      { status: 500 }
    );
  }
}

import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser, SESSION_COOKIE_NAME } from "@/lib/auth";

const ALLOWED_COURTS = new Set([
  "Court 1",
  "Court 2",
  "Court 3",
  "Court 4",
  "Court 5",
  "Court 6",
]);

const ALLOWED_TIMES = new Set([
  "06:00", "07:00", "08:00", "09:00", "10:00", "11:00",
  "12:00", "13:00", "14:00", "15:00", "16:00", "17:00",
  "18:00", "19:00", "20:00", "21:00", "22:00",
]);

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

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
      select: { id: true, court: true, date: true, time: true, status: true },
    });

    return NextResponse.json({ bookings }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "Unable to load bookings.", code: "SERVER_ERROR" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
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

    const body = (await request.json().catch(() => null)) as {
      court?: unknown;
      date?: unknown;
      time?: unknown;
    } | null;

    const court = typeof body?.court === "string" ? body.court.trim() : "";
    const date = typeof body?.date === "string" ? body.date.trim() : "";
    const time = typeof body?.time === "string" ? body.time.trim() : "";

    if (!ALLOWED_COURTS.has(court) || !DATE_REGEX.test(date) || !ALLOWED_TIMES.has(time)) {
      return NextResponse.json(
        { error: "Please select a valid court, date, and time slot.", code: "VALIDATION_ERROR" },
        { status: 400 }
      );
    }

    const conflict = await prisma.courtBooking.findFirst({
      where: { court, date, time, status: "Confirmed" },
      select: { id: true },
    });

    if (conflict) {
      return NextResponse.json(
        { error: `${court} is already booked for ${date} at ${time}.`, code: "SLOT_TAKEN" },
        { status: 409 }
      );
    }

    const booking = await prisma.courtBooking.create({
      data: {
        userId: user.id,
        court,
        date,
        time,
        status: "Confirmed",
      },
      select: { id: true, court: true, date: true, time: true, status: true },
    });

    return NextResponse.json({ booking }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Unable to create booking right now. Please try again.", code: "SERVER_ERROR" },
      { status: 500 }
    );
  }
}

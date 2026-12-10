import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser, SESSION_COOKIE_NAME, toUserProfile } from "@/lib/auth";

const ALLOWED_TIERS = new Set(["Member", "Silver", "Gold", "Pro"]);

const USER_SELECT = {
  id: true,
  email: true,
  name: true,
  tier: true,
  matchesPlayed: true,
  winRate: true,
  ladderRank: true,
};

export async function GET() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    const currentUser = await getSessionUser(token);

    if (!currentUser) {
      return NextResponse.json(
        { error: "Unauthorized", code: "UNAUTHENTICATED" },
        { status: 401 }
      );
    }

    const users = await prisma.user.findMany({
      orderBy: [{ createdAt: "desc" }],
      select: USER_SELECT,
    });

    return NextResponse.json(
      { currentUserId: currentUser.id, users: users.map(toUserProfile) },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to load users.", code: "SERVER_ERROR" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    const currentUser = await getSessionUser(token);

    if (!currentUser) {
      return NextResponse.json(
        { error: "Unauthorized", code: "UNAUTHENTICATED" },
        { status: 401 }
      );
    }

    const body = (await request.json().catch(() => null)) as {
      id?: unknown;
      name?: unknown;
      tier?: unknown;
      ladderRank?: unknown;
    } | null;

    const id = typeof body?.id === "string" ? body.id.trim() : "";
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    const tier = typeof body?.tier === "string" ? body.tier.trim() : "";
    const rawRank = body?.ladderRank;

    if (!id || !name || !ALLOWED_TIERS.has(tier)) {
      return NextResponse.json(
        { error: "Valid user id, name, and tier are required.", code: "VALIDATION_ERROR" },
        { status: 400 }
      );
    }

    let ladderRank: number | null = null;
    if (rawRank !== null && rawRank !== undefined && rawRank !== "") {
      const parsed = Number(rawRank);
      if (!Number.isInteger(parsed) || parsed < 1) {
        return NextResponse.json(
          { error: "Ladder rank must be a positive whole number.", code: "VALIDATION_ERROR" },
          { status: 400 }
        );
      }
      ladderRank = parsed;
    }

    const existing = await prisma.user.findUnique({ where: { id }, select: { id: true } });
    if (!existing) {
      return NextResponse.json(
        { error: "User not found.", code: "NOT_FOUND" },
        { status: 404 }
      );
    }

    const updated = await prisma.user.update({
      where: { id },
      data: { name, tier, ladderRank },
      select: USER_SELECT,
    });

    return NextResponse.json({ user: toUserProfile(updated) }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "Unable to update user.", code: "SERVER_ERROR" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    const currentUser = await getSessionUser(token);

    if (!currentUser) {
      return NextResponse.json(
        { error: "Unauthorized", code: "UNAUTHENTICATED" },
        { status: 401 }
      );
    }

    const body = (await request.json().catch(() => null)) as { id?: unknown } | null;
    const id = typeof body?.id === "string" ? body.id.trim() : "";

    if (!id) {
      return NextResponse.json(
        { error: "User id is required.", code: "VALIDATION_ERROR" },
        { status: 400 }
      );
    }

    if (id === currentUser.id) {
      return NextResponse.json(
        { error: "You cannot delete your own active account.", code: "SELF_DELETE_FORBIDDEN" },
        { status: 400 }
      );
    }

    const existing = await prisma.user.findUnique({ where: { id }, select: { id: true } });
    if (!existing) {
      return NextResponse.json(
        { error: "User not found.", code: "NOT_FOUND" },
        { status: 404 }
      );
    }

    await prisma.user.delete({ where: { id } });
    return NextResponse.json({ deletedId: id }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "Unable to remove user.", code: "SERVER_ERROR" },
      { status: 500 }
    );
  }
}

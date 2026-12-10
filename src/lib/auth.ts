import crypto from "crypto";
import { promisify } from "util";
import { prisma } from "./prisma";
import type { UserProfile } from "@/types/auth";

const scryptAsync = promisify(crypto.scrypt);

export const SESSION_COOKIE_NAME = "courtside_session";
const SHORT_SESSION_SECONDS = 60 * 60 * 24; // 1 day
const LONG_SESSION_SECONDS = 60 * 60 * 24 * 30; // 30 days
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  return EMAIL_REGEX.test(normalizeEmail(email));
}

export function isValidPassword(password: string): boolean {
  return typeof password === "string" && password.trim().length > 0 && password.length >= 6;
}

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = (await scryptAsync(password, salt, 64)) as Buffer;
  return `${salt}:${derived.toString("hex")}`;
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const keyBuf = Buffer.from(keyHex, "hex");
  const derived = (await scryptAsync(password, salt, 64)) as Buffer;
  if (keyBuf.length !== derived.length) return false;
  return crypto.timingSafeEqual(keyBuf, derived);
}

export function hashSessionToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export function getSessionCookieOptions(maxAgeSeconds: number) {
  return {
    name: SESSION_COOKIE_NAME,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: maxAgeSeconds,
  };
}

export function toUserProfile(user: {
  id: string;
  email: string;
  name: string;
  tier: string;
  matchesPlayed: number;
  winRate: string;
  ladderRank: number | null;
}): UserProfile {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    tier: user.tier,
    matchesPlayed: user.matchesPlayed,
    winRate: user.winRate,
    ladderRank: user.ladderRank,
  };
}

export async function createSession(userId: string, rememberMe = false) {
  const token = crypto.randomBytes(32).toString("hex");
  const tokenHash = hashSessionToken(token);
  const maxAgeSeconds = rememberMe ? LONG_SESSION_SECONDS : SHORT_SESSION_SECONDS;
  const expiresAt = new Date(Date.now() + maxAgeSeconds * 1000);

  await prisma.session.create({
    data: {
      tokenHash,
      userId,
      expiresAt,
    },
  });

  return { token, maxAgeSeconds, expiresAt };
}

export async function getSessionUser(token: string | undefined): Promise<UserProfile | null> {
  if (!token) return null;
  const tokenHash = hashSessionToken(token);
  const session = await prisma.session.findUnique({
    where: { tokenHash },
    include: { user: true },
  });

  if (!session) return null;
  if (session.expiresAt.getTime() <= Date.now()) {
    await prisma.session.delete({ where: { id: session.id } }).catch(() => {});
    return null;
  }

  return toUserProfile(session.user);
}

export async function revokeSession(token: string | undefined): Promise<void> {
  if (!token) return;
  const tokenHash = hashSessionToken(token);
  await prisma.session.deleteMany({ where: { tokenHash } });
}

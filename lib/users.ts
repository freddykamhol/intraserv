import { randomBytes, scryptSync, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { getSessions, getUsers, saveSessions } from "./store";
import type { PublicUser, UserRecord } from "./types";

export const SESSION_COOKIE = "am_session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 Tage

export function hashPassword(password: string): string {
  const salt = randomBytes(16);
  const hash = scryptSync(password, salt, 64);
  return `scrypt:${salt.toString("hex")}:${hash.toString("hex")}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split(":");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const expected = Buffer.from(parts[2], "hex");
  const actual = scryptSync(password, Buffer.from(parts[1], "hex"), 64);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

/** 128-Bit-Token (16 Zufallsbytes, hex-kodiert). */
export function generateUserToken(): string {
  return randomBytes(16).toString("hex");
}

export function isValidUserToken(token: string): boolean {
  return /^[0-9a-f]{32}$/i.test(token);
}

export async function createSession(userId: string): Promise<string> {
  const token = randomBytes(32).toString("hex");
  const sessions = await getSessions();
  const now = Date.now();
  const valid = sessions.filter((session) => Date.parse(session.expiresAt) > now);
  valid.push({
    token,
    userId,
    expiresAt: new Date(now + SESSION_MAX_AGE_SECONDS * 1000).toISOString(),
  });
  await saveSessions(valid);
  return token;
}

export async function destroySession(token: string): Promise<void> {
  const sessions = await getSessions();
  await saveSessions(sessions.filter((session) => session.token !== token));
}

export async function getCurrentUser(): Promise<UserRecord | null> {
  const cookieStore = await cookies();
  const sessionToken = cookieStore.get(SESSION_COOKIE)?.value;
  if (!sessionToken) return null;
  const sessions = await getSessions();
  const session = sessions.find((item) => item.token === sessionToken);
  if (!session || Date.parse(session.expiresAt) <= Date.now()) return null;
  const users = await getUsers();
  return users.find((user) => user.id === session.userId) ?? null;
}

export function sessionCookieHeader(token: string): string {
  return `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_MAX_AGE_SECONDS}`;
}

export function clearSessionCookieHeader(): string {
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
}

export function publicUser(user: UserRecord): PublicUser {
  return {
    id: user.id,
    username: user.username,
    role: user.role,
    token: user.token,
    createdAt: user.createdAt,
  };
}

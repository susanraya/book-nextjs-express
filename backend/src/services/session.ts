/**
 * Session issuing, lookup and revocation.
 *
 * A session is an opaque random token stored in the `sessions` table, naming the account
 * it signs in and when it stops being usable on its own. Expiry is enforced here: a token
 * found past its `expiresAt` is treated exactly like one that was never issued, so a
 * stale session cannot reach anything a fresh sign-in would.
 */
import { randomUUID } from "node:crypto";

import { and, eq, gt } from "drizzle-orm";

import { db } from "../db.js";
import { sessions } from "../schema.js";

/** How long an issued session stays usable, from `SESSION_TIMEOUT_MINUTES`. */
export function sessionTimeoutMinutes(): number {
  const raw = Number(process.env.SESSION_TIMEOUT_MINUTES);
  return Number.isFinite(raw) && raw > 0 ? raw : 30;
}

/** Issues a new session token for an account id, expiring after the configured timeout. */
export async function createSession(userId: string): Promise<string> {
  const database = await db();
  const token = randomUUID();
  const expiresAt = new Date(Date.now() + sessionTimeoutMinutes() * 60_000);
  await database.insert(sessions).values({ token, userId, expiresAt });
  return token;
}

/** Deletes a session token server-side: once removed, it is found by nothing. */
export async function deleteSession(token: string): Promise<void> {
  const database = await db();
  await database.delete(sessions).where(eq(sessions.token, token));
}

/**
 * The account id for a token that is both known and not past its expiry; null for a
 * missing, unknown, revoked or expired token, so every one of those is treated the same:
 * as signed out.
 */
export async function findActiveSessionUserId(token: string | undefined): Promise<string | null> {
  if (!token) return null;
  const database = await db();
  const rows = await database
    .select({ userId: sessions.userId })
    .from(sessions)
    .where(and(eq(sessions.token, token), gt(sessions.expiresAt, new Date())))
    .limit(1);
  return rows[0]?.userId ?? null;
}

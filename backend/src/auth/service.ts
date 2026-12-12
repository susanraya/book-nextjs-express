/**
 * Registration and session logic for the auth component.
 *
 * A session is an opaque random token stored in the `sessions` table, naming the account
 * it signs in. Passwords are never stored or returned in plaintext: only their bcrypt hash.
 */
import { randomUUID } from "node:crypto";

import bcrypt from "bcryptjs";
import { and, eq, gt } from "drizzle-orm";

import type { AuthUser } from "../api-models.js";
import { db } from "../db.js";
import { sessions, users } from "../schema.js";

const HASH_ROUNDS = 10;

/** How long an issued session stays usable, from `SESSION_TIMEOUT_MINUTES`. */
function sessionTimeoutMinutes(): number {
  const raw = Number(process.env.SESSION_TIMEOUT_MINUTES);
  return Number.isFinite(raw) && raw > 0 ? raw : 30;
}

/** True when an account already exists for this email. */
export async function emailIsTaken(email: string): Promise<boolean> {
  const database = await db();
  const rows = await database.select().from(users).where(eq(users.email, email)).limit(1);
  return rows.length > 0;
}

/**
 * Creates the account with a hashed password and issues a session for it. Callers must
 * check `emailIsTaken` first: this never checks, so it never rejects a duplicate itself.
 */
export async function registerUser(
  email: string,
  password: string,
): Promise<{ token: string; user: AuthUser }> {
  const database = await db();
  const passwordHash = await bcrypt.hash(password, HASH_ROUNDS);
  const id = randomUUID();
  await database.insert(users).values({ id, email, passwordHash });

  const token = await issueSession(id);
  return { token, user: { id, email } };
}

/** Issues a new session token for an existing account id. */
export async function issueSession(userId: string): Promise<string> {
  const database = await db();
  const token = randomUUID();
  const expiresAt = new Date(Date.now() + sessionTimeoutMinutes() * 60_000);
  await database.insert(sessions).values({ token, userId, expiresAt });
  return token;
}

/** Revokes a session token server-side: once removed, it is found by nothing. */
export async function revokeSession(token: string): Promise<void> {
  const database = await db();
  await database.delete(sessions).where(eq(sessions.token, token));
}

/**
 * Verifies the email and password against the stored hash and issues a session on
 * success. Returns null on any mismatch (unknown email or wrong password) so the caller
 * answers both cases with the same generic message, never revealing which was wrong.
 */
export async function signIn(
  email: string,
  password: string,
): Promise<{ token: string; user: AuthUser } | null> {
  const database = await db();
  const rows = await database.select().from(users).where(eq(users.email, email)).limit(1);
  const row = rows[0];
  if (!row) return null;

  const matches = await bcrypt.compare(password, row.passwordHash);
  if (!matches) return null;

  const token = await issueSession(row.id);
  return { token, user: { id: row.id, email: row.email } };
}

/** The signed-in user for a bearer token, or null when the token is missing or unknown. */
export async function userFromToken(token: string | undefined): Promise<AuthUser | null> {
  if (!token) return null;
  const database = await db();
  const rows = await database
    .select({ id: users.id, email: users.email })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(and(eq(sessions.token, token), gt(sessions.expiresAt, new Date())))
    .limit(1);
  return rows[0] ?? null;
}

/**
 * Registration and sign-in logic for the auth component.
 *
 * Password hashing lives in `services/password.ts` and session issuing, lookup and
 * revocation lives in `services/session.ts`; this module wires the two together with the
 * `users` table.
 */
import { randomUUID } from "node:crypto";

import { eq } from "drizzle-orm";

import type { AuthUser } from "../api-models.js";
import { db } from "../db.js";
import { hashPassword, verifyPassword } from "../services/password.js";
import { createSession, deleteSession, findActiveSessionUserId } from "../services/session.js";
import { users } from "../schema.js";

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
  const passwordHash = await hashPassword(password);
  const id = randomUUID();
  await database.insert(users).values({ id, email, passwordHash });

  const token = await issueSession(id);
  return { token, user: { id, email } };
}

/** Issues a new session token for an existing account id. */
export async function issueSession(userId: string): Promise<string> {
  return createSession(userId);
}

/** Revokes a session token server-side: once removed, it is found by nothing. */
export async function revokeSession(token: string): Promise<void> {
  await deleteSession(token);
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

  const matches = await verifyPassword(password, row.passwordHash);
  if (!matches) return null;

  const token = await issueSession(row.id);
  return { token, user: { id: row.id, email: row.email } };
}

/** The signed-in user for a bearer token, or null when the session is missing, unknown, revoked or expired. */
export async function userFromToken(token: string | undefined): Promise<AuthUser | null> {
  const userId = await findActiveSessionUserId(token);
  if (!userId) return null;

  const database = await db();
  const rows = await database
    .select({ id: users.id, email: users.email })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  return rows[0] ?? null;
}

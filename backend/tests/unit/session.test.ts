/**
 * US-005.1: Session expiry enforcement.
 *
 * Covers AC-009: once a session has passed its expiry, it is found by nothing, the same
 * as a session that was revoked or never issued.
 */
import { describe, expect, it } from "vitest";

import { randomUUID } from "node:crypto";

import { db } from "../../src/db.js";
import { sessions, users } from "../../src/schema.js";
import {
  createSession,
  deleteSession,
  findActiveSessionUserId,
  sessionTimeoutMinutes,
} from "../../src/services/session.js";

/** Inserts a bare account and returns its id, so a session can reference it. */
async function createUser(): Promise<string> {
  const database = await db();
  const id = randomUUID();
  await database.insert(users).values({ id, email: `${id}@example.com`, passwordHash: "hash" });
  return id;
}

describe("sessionTimeoutMinutes", () => {
  it("falls back to 30 when SESSION_TIMEOUT_MINUTES is unset or not a positive number", () => {
    const previous = process.env.SESSION_TIMEOUT_MINUTES;
    delete process.env.SESSION_TIMEOUT_MINUTES;
    expect(sessionTimeoutMinutes()).toBe(30);

    process.env.SESSION_TIMEOUT_MINUTES = "0";
    expect(sessionTimeoutMinutes()).toBe(30);

    process.env.SESSION_TIMEOUT_MINUTES = "not-a-number";
    expect(sessionTimeoutMinutes()).toBe(30);

    if (previous === undefined) {
      delete process.env.SESSION_TIMEOUT_MINUTES;
    } else {
      process.env.SESSION_TIMEOUT_MINUTES = previous;
    }
  });

  it("reads a configured positive value", () => {
    const previous = process.env.SESSION_TIMEOUT_MINUTES;
    process.env.SESSION_TIMEOUT_MINUTES = "5";
    expect(sessionTimeoutMinutes()).toBe(5);

    if (previous === undefined) {
      delete process.env.SESSION_TIMEOUT_MINUTES;
    } else {
      process.env.SESSION_TIMEOUT_MINUTES = previous;
    }
  });
});

describe("createSession / findActiveSessionUserId", () => {
  it("ac009 finds the account id for a freshly issued, unexpired token", async () => {
    const userId = await createUser();
    const token = await createSession(userId);

    expect(await findActiveSessionUserId(token)).toBe(userId);
  });

  it("ac009 treats a missing or unknown token as signed out", async () => {
    expect(await findActiveSessionUserId(undefined)).toBeNull();
    expect(await findActiveSessionUserId("never-issued-token")).toBeNull();
  });

  it("ac009 treats a token past its expiry as signed out", async () => {
    const userId = await createUser();
    const database = await db();
    const token = "session-test-expired-token";
    await database.insert(sessions).values({
      token,
      userId,
      expiresAt: new Date(Date.now() - 1000),
    });

    expect(await findActiveSessionUserId(token)).toBeNull();
  });
});

describe("deleteSession", () => {
  it("ac009 removes the session row so it is no longer found", async () => {
    const userId = await createUser();
    const token = await createSession(userId);
    expect(await findActiveSessionUserId(token)).toBe(userId);

    await deleteSession(token);

    expect(await findActiveSessionUserId(token)).toBeNull();
    const database = await db();
    const rows = await database.select().from(sessions);
    expect(rows.find((row) => row.token === token)).toBeUndefined();
  });
});

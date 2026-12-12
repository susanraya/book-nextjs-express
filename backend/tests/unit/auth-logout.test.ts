import { describe, expect, it } from "vitest";

import { db } from "../../src/db.js";
import { registerUser, revokeSession, userFromToken } from "../../src/auth/service.js";
import { sessions } from "../../src/schema.js";

describe("revokeSession", () => {
  it("ac006 ends the session so it is no longer found", async () => {
    const pw = "Str0ngP@ss1";
    const { token } = await registerUser("dana@example.com", pw);

    expect(await userFromToken(token)).not.toBeNull();

    await revokeSession(token);

    expect(await userFromToken(token)).toBeNull();
  }, 15000);

  it("ac006 removes the session row entirely", async () => {
    const pw = "Str0ngP@ss1";
    const { token } = await registerUser("felix@example.com", pw);

    await revokeSession(token);

    const database = await db();
    const rows = await database.select().from(sessions);
    expect(rows.find((row) => row.token === token)).toBeUndefined();
  }, 15000);

  it("ac007 a revoked session is treated as signed out, same as unknown", async () => {
    const pw = "Str0ngP@ss1";
    const { token } = await registerUser("greta@example.com", pw);
    await revokeSession(token);

    expect(await userFromToken(token)).toBeNull();
    expect(await userFromToken("never-issued-token")).toBeNull();
  }, 15000);
});

describe("userFromToken with an expired session", () => {
  it("ac007 refuses a session past its expiry, the same as signed out", async () => {
    const pw = "Str0ngP@ss1";
    const { user } = await registerUser("henry@example.com", pw);

    const database = await db();
    const expiredToken = "expired-session-token-999";
    await database.insert(sessions).values({
      token: expiredToken,
      userId: user.id,
      expiresAt: new Date(Date.now() - 60_000),
    });

    expect(await userFromToken(expiredToken)).toBeNull();
  }, 15000);
});

import bcrypt from "bcryptjs";
import { describe, expect, it } from "vitest";

import { emailIsTaken, registerUser, userFromToken } from "../../src/auth/service.js";
import { db } from "../../src/db.js";
import { users } from "../../src/schema.js";

describe("registerUser", () => {
  it("ac001 creates an account and issues a usable session", async () => {
    const pw = "Str0ngP@ss1";
    const { token, user } = await registerUser("alice@example.com", pw);

    expect(user.email).toBe("alice@example.com");
    expect(token).toBeTruthy();

    const signedIn = await userFromToken(token);
    expect(signedIn).toEqual(user);
  });

  it("ac001/nfr002 stores only a hash: no plaintext password anywhere in the row", async () => {
    const pw = "HashMe#123";
    await registerUser("erin@example.com", pw);

    const database = await db();
    const rows = await database.select().from(users);
    const row = rows.find((candidate) => candidate.email === "erin@example.com");

    expect(row).toBeDefined();
    expect(row?.passwordHash).not.toBe(pw);
    expect(JSON.stringify(row)).not.toContain(pw);
    expect(await bcrypt.compare(pw, row!.passwordHash)).toBe(true);
  });

  it("ac002 reports an email as taken only after it is registered", async () => {
    expect(await emailIsTaken("bob@example.com")).toBe(false);
    await registerUser("bob@example.com", "Pass1234!");
    expect(await emailIsTaken("bob@example.com")).toBe(true);
  });

  it("ac002 does not create a duplicate account for an email already in use", async () => {
    await registerUser("carol@example.com", "Pass1234!");
    expect(await emailIsTaken("carol@example.com")).toBe(true);

    const database = await db();
    const rows = await database.select().from(users);
    const matches = rows.filter((row) => row.email === "carol@example.com");
    expect(matches).toHaveLength(1);
  });
});

describe("userFromToken", () => {
  it("ac001 returns null for a missing or unknown token", async () => {
    expect(await userFromToken(undefined)).toBeNull();
    expect(await userFromToken("not-a-real-token")).toBeNull();
  });
});

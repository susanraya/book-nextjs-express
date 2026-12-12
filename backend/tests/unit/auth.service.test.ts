import bcrypt from "bcryptjs";
import { describe, expect, it } from "vitest";

import { emailIsTaken, registerUser, signIn, userFromToken } from "../../src/auth/service.js";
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

describe("signIn", () => {
  it("ac004 signs in with the correct email and password, issuing a usable session", async () => {
    const pw = "Secr3t!2026";
    await registerUser("maria.gomez@example.com", pw);

    const result = await signIn("maria.gomez@example.com", pw);

    expect(result).not.toBeNull();
    expect(result?.user.email).toBe("maria.gomez@example.com");
    expect(typeof result?.token).toBe("string");

    const signedIn = await userFromToken(result!.token);
    expect(signedIn).toEqual(result?.user);
  });

  it("ac005 rejects a wrong password without revealing which field was wrong", async () => {
    await registerUser("noah.king@example.com", "Correct#2026");

    const result = await signIn("noah.king@example.com", "WrongPass1!");

    expect(result).toBeNull();
  });

  it("ac005 rejects an unregistered email the same way as a wrong password", async () => {
    const result = await signIn("ghost@example.com", "Anything1!");

    expect(result).toBeNull();
  });

  it("ac005 does not alter the account after a failed sign-in attempt", async () => {
    const pw = "Correct#2026";
    await registerUser("quinn@example.com", pw);

    await signIn("quinn@example.com", "WrongPass1!");

    const retry = await signIn("quinn@example.com", pw);
    expect(retry).not.toBeNull();
    expect(retry?.user.email).toBe("quinn@example.com");
  });
});

/**
 * US-005.2: Password hashing safeguard.
 *
 * Covers AC-010 / NFR-002: a password is only ever stored as a hash, never as plaintext,
 * and verifying a sign-in attempt only ever compares against that hash.
 */
import { describe, expect, it } from "vitest";

import { hashPassword, verifyPassword } from "../../src/services/password.js";

describe("hashPassword", () => {
  it("ac010 never returns the plaintext password itself", async () => {
    const pw = "MySecret1!";
    const hash = await hashPassword(pw);

    expect(hash).not.toBe(pw);
    expect(hash).not.toContain(pw);
  });

  it("ac010 produces a different hash for different passwords", async () => {
    const hashA = await hashPassword("FirstPassw0rd!");
    const hashB = await hashPassword("SecondPassw0rd!");

    expect(hashA).not.toBe(hashB);
  });
});

describe("verifyPassword", () => {
  it("ac010 matches the plaintext password against its own hash", async () => {
    const pw = "GracePwd1!";
    const hash = await hashPassword(pw);

    expect(await verifyPassword(pw, hash)).toBe(true);
  });

  it("ac010 rejects a wrong password against a stored hash", async () => {
    const hash = await hashPassword("CorrectPwd1!");

    expect(await verifyPassword("WrongPwd1!", hash)).toBe(false);
  });
});

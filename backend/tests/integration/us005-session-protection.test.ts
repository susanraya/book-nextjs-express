/**
 * US-005: Sessions expire and protect access.
 *
 * Covers AC-009 (an expired or revoked session is treated as signed out, blocking
 * access to protected endpoints) and AC-010 (only hashed passwords are ever stored,
 * never a plaintext copy) for GET /me and related endpoints.
 */
import request from "supertest";
import { describe, expect, it } from "vitest";

import { createApp } from "../../src/app.js";
import { db } from "../../src/db.js";
import { users } from "../../src/schema.js";

// Configures the session's lifetime to 2 seconds for the duration of the callback, via
// the environment variable the backend reads it from, and restores the previous value
// afterwards so other tests keep the default lifetime.
async function withShortSessionExpiry<T>(fn: () => Promise<T>): Promise<T> {
  const previous = process.env.SESSION_TIMEOUT_MINUTES;
  process.env.SESSION_TIMEOUT_MINUTES = String(2 / 60);
  try {
    return await fn();
  } finally {
    if (previous === undefined) {
      delete process.env.SESSION_TIMEOUT_MINUTES;
    } else {
      process.env.SESSION_TIMEOUT_MINUTES = previous;
    }
  }
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

describe("Session expiry protects access (AC-009)", () => {
  it("TC-049 Expired session is rejected on GET /me", async () => {
    await withShortSessionExpiry(async () => {
      const app = createApp();
      const pw = "Passw0rd1!";

      await request(app).post("/auth/register").send({ email: "alice@example.com", password: pw });

      const loginResponse = await request(app)
        .post("/auth/login")
        .send({ email: "alice@example.com", password: pw });

      expect(loginResponse.status).toBe(200);
      expect(typeof loginResponse.body.token).toBe("string");

      const tok = loginResponse.body.token;

      await wait(2500);

      const meResponse = await request(app).get("/me").set("Authorization", `Bearer ${tok}`);

      expect(meResponse.status).toBe(401);
      expect(meResponse.body.email).toBeUndefined();
    });
  }, 15000);

  it("TC-050 Expired session cannot reach shelf data", async () => {
    await withShortSessionExpiry(async () => {
      const app = createApp();
      const pw = "Boby0098!";

      await request(app).post("/auth/register").send({ email: "bob@example.com", password: pw });

      const loginResponse = await request(app)
        .post("/auth/login")
        .send({ email: "bob@example.com", password: pw });

      expect(loginResponse.status).toBe(200);
      expect(typeof loginResponse.body.token).toBe("string");

      const tok = loginResponse.body.token;

      const shelfResponse = await request(app)
        .post("/shelves")
        .set("Authorization", `Bearer ${tok}`)
        .send({ name: "Fiction" });

      expect(shelfResponse.status).toBe(200);

      await wait(2500);

      const shelvesResponse = await request(app)
        .get("/shelves")
        .set("Authorization", `Bearer ${tok}`);

      expect(shelvesResponse.status).toBe(401);
      expect(shelvesResponse.body.shelves).toBeUndefined();
    });
  }, 15000);

  it("TC-052 A logged-out session cannot access protected endpoints", async () => {
    const app = createApp();
    const pw = "Carol2024!";

    await request(app)
      .post("/auth/register")
      .send({ email: "carol.diaz@example.com", password: pw });

    const loginResponse = await request(app)
      .post("/auth/login")
      .send({ email: "carol.diaz@example.com", password: pw });

    expect(loginResponse.status).toBe(200);
    expect(typeof loginResponse.body.token).toBe("string");

    const tok = loginResponse.body.token;

    const logoutResponse = await request(app)
      .post("/auth/logout")
      .set("Authorization", `Bearer ${tok}`);

    expect(logoutResponse.status).toBe(200);

    const meResponse = await request(app).get("/me").set("Authorization", `Bearer ${tok}`);

    expect(meResponse.status).toBe(401);
    expect(meResponse.body.email).toBeUndefined();
  });
});

describe("Stored passwords are always hashed (AC-010)", () => {
  it("TC-054 Stored password is hashed, never plaintext, after registration", async () => {
    const app = createApp();
    const pw = "MySecret1!";

    const registerResponse = await request(app)
      .post("/auth/register")
      .send({ email: "grace.hoff@example.com", password: pw });

    expect(registerResponse.status).toBe(201);

    const database = await db();
    const rows = await database.select().from(users);
    const row = rows.find((candidate) => candidate.email === "grace.hoff@example.com");

    expect(row).toBeDefined();
    expect(row?.passwordHash).not.toBe(pw);
    expect(JSON.stringify(row)).not.toContain(pw);
  });

  it("TC-055 Signing in afterwards does not introduce a plaintext copy of the password", async () => {
    const app = createApp();
    const pw = "GracePwd1!";

    const registerResponse = await request(app)
      .post("/auth/register")
      .send({ email: "henry.boyle@example.com", password: pw });

    expect(registerResponse.status).toBe(201);

    const loginResponse = await request(app)
      .post("/auth/login")
      .send({ email: "henry.boyle@example.com", password: pw });

    expect(loginResponse.status).toBe(200);
    expect(typeof loginResponse.body.token).toBe("string");

    const database = await db();
    const rows = await database.select().from(users);
    const row = rows.find((candidate) => candidate.email === "henry.boyle@example.com");

    expect(row).toBeDefined();
    expect(row?.passwordHash).not.toBe(pw);
    expect(JSON.stringify(row)).not.toContain(pw);
  });
});

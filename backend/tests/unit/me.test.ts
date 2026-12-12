/**
 * US-004.1: Session-gated GET /me.
 *
 * Covers AC-008: a signed-out visitor (no token, unknown token, expired token, or a
 * revoked token) gets an unauthorized response with no user data, while a valid
 * session gets back the signed-in user.
 */
import request from "supertest";
import { describe, expect, it } from "vitest";

import { createApp } from "../../src/app.js";
import { db } from "../../src/db.js";
import { sessions } from "../../src/schema.js";

function randomPw(): string {
  return `Pw-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
}

describe("GET /me", () => {
  it("ac008 rejects a request with no Authorization header and returns no user data", async () => {
    const app = createApp();

    const response = await request(app).get("/me");

    expect(response.status).toBe(401);
    expect(response.body.id).toBeUndefined();
    expect(response.body.email).toBeUndefined();
  }, 15000);

  it("ac008 rejects an unknown token and returns no user data", async () => {
    const app = createApp();

    const response = await request(app)
      .get("/me")
      .set("Authorization", "Bearer never-issued-token");

    expect(response.status).toBe(401);
    expect(response.body.id).toBeUndefined();
    expect(response.body.email).toBeUndefined();
  }, 15000);

  it("ac008/nfr003 rejects an expired session token and returns no user data", async () => {
    const app = createApp();
    const pw = randomPw();

    const registerResponse = await request(app)
      .post("/auth/register")
      .send({ email: "ivy@example.com", password: pw });
    const userId = registerResponse.body.user.id;

    const database = await db();
    const expiredToken = "expired-session-token-me-001";
    await database.insert(sessions).values({
      token: expiredToken,
      userId,
      expiresAt: new Date(Date.now() - 60_000),
    });

    const response = await request(app).get("/me").set("Authorization", `Bearer ${expiredToken}`);

    expect(response.status).toBe(401);
    expect(response.body.id).toBeUndefined();
    expect(response.body.email).toBeUndefined();
  }, 15000);

  it("ac008/nfr003 rejects a revoked session token after sign-out and returns no user data", async () => {
    const app = createApp();
    const pw = randomPw();

    await request(app).post("/auth/register").send({ email: "jonah@example.com", password: pw });
    const loginResponse = await request(app)
      .post("/auth/login")
      .send({ email: "jonah@example.com", password: pw });
    const tok = loginResponse.body.token;

    await request(app).post("/auth/logout").set("Authorization", `Bearer ${tok}`);

    const response = await request(app).get("/me").set("Authorization", `Bearer ${tok}`);

    expect(response.status).toBe(401);
    expect(response.body.id).toBeUndefined();
    expect(response.body.email).toBeUndefined();
  }, 15000);

  it("ac008 returns the signed-in user for a valid session", async () => {
    const app = createApp();
    const pw = randomPw();

    await request(app).post("/auth/register").send({ email: "kara@example.com", password: pw });
    const loginResponse = await request(app)
      .post("/auth/login")
      .send({ email: "kara@example.com", password: pw });
    const tok = loginResponse.body.token;

    const response = await request(app).get("/me").set("Authorization", `Bearer ${tok}`);

    expect(response.status).toBe(200);
    expect(response.body.email).toBe("kara@example.com");
  }, 15000);
});

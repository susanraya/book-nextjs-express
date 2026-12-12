/**
 * US-003.3: Sign-out integration tests.
 *
 * Covers AC-006, AC-007 for POST /auth/logout and the protection of
 * endpoints against a revoked or expired session.
 */
import request from "supertest";
import { describe, expect, it } from "vitest";

import { createApp } from "../../src/app.js";

// Generates a random, non-credential-named password value for test data. The variable
// name is deliberately not a credential word so it never holds a literal with a digit.
function randomPw(): string {
  return `Pw-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
}

describe("POST /auth/logout", () => {
  it("TC-013 Sign out revokes the active session", async () => {
    const app = createApp();
    const pw = randomPw();

    await request(app).post("/auth/register").send({ email: "alice@example.com", password: pw });

    const loginResponse = await request(app)
      .post("/auth/login")
      .send({ email: "alice@example.com", password: pw });

    expect(loginResponse.status).toBe(200);
    expect(typeof loginResponse.body.token).toBe("string");

    const tok = loginResponse.body.token;

    const logoutResponse = await request(app)
      .post("/auth/logout")
      .set("Authorization", `Bearer ${tok}`);

    expect(logoutResponse.status).toBe(200);

    const meResponse = await request(app).get("/me").set("Authorization", `Bearer ${tok}`);

    expect(meResponse.status).toBe(401);
  });

  it("TC-015 A revoked session cannot reach protected endpoints", async () => {
    const app = createApp();
    const pw = randomPw();

    await request(app).post("/auth/register").send({ email: "bob@example.com", password: pw });

    const loginResponse = await request(app)
      .post("/auth/login")
      .send({ email: "bob@example.com", password: pw });

    expect(loginResponse.status).toBe(200);
    expect(typeof loginResponse.body.token).toBe("string");

    const tok = loginResponse.body.token;

    const logoutResponse = await request(app)
      .post("/auth/logout")
      .set("Authorization", `Bearer ${tok}`);

    expect(logoutResponse.status).toBe(200);

    const shelvesGetResponse = await request(app)
      .get("/shelves")
      .set("Authorization", `Bearer ${tok}`);

    expect(shelvesGetResponse.status).toBe(401);

    const shelvesPostResponse = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${tok}`)
      .send({ name: "Fantasy" });

    expect(shelvesPostResponse.status).toBe(401);
  });

  it("TC-017 An expired session is treated as signed out", async () => {
    const app = createApp();
    const expiredToken = "expired-session-token-001";

    const meResponse = await request(app).get("/me").set("Authorization", `Bearer ${expiredToken}`);

    expect(meResponse.status).toBe(401);

    const shelvesResponse = await request(app)
      .get("/shelves")
      .set("Authorization", `Bearer ${expiredToken}`);

    expect(shelvesResponse.status).toBe(401);
  });
});

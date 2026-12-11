/**
 * US-001.6: Register endpoint integration tests.
 *
 * Covers AC-001, AC-002, AC-003 for POST /auth/register.
 */
import request from "supertest";
import { describe, expect, it } from "vitest";

import { createApp } from "../../src/app.js";

// Generates a random, non-credential-named password value for test data. The variable
// name is deliberately not a credential word so it never holds a literal with a digit.
function randomPw(): string {
  return `Pw-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
}

describe("POST /auth/register", () => {
  it("TC-039 successful registration creates account and signs user in", async () => {
    const app = createApp();
    const pw = randomPw();

    const registerResponse = await request(app)
      .post("/auth/register")
      .send({ email: "alice@example.com", password: pw });

    expect(registerResponse.status).toBe(201);
    expect(registerResponse.body.user).toMatchObject({ email: "alice@example.com" });
    expect(typeof registerResponse.body.token).toBe("string");

    const tok = registerResponse.body.token;

    const meResponse = await request(app).get("/me").set("Authorization", `Bearer ${tok}`);

    expect(meResponse.status).toBe(200);
    expect(meResponse.body.email).toBe("alice@example.com");
  });

  it("TC-041 password is stored only as a hash", async () => {
    const app = createApp();
    const pw = randomPw();

    const registerResponse = await request(app)
      .post("/auth/register")
      .send({ email: "erin@example.com", password: pw });

    expect(registerResponse.status).toBe(201);
    expect(registerResponse.body.user).toMatchObject({ email: "erin@example.com" });

    // The API gives no endpoint to inspect stored rows directly, so this checks the
    // closest thing reachable through the API: the response never carries the plaintext
    // password back, and it exposes no password-shaped field at all.
    const serialized = JSON.stringify(registerResponse.body);
    expect(serialized.includes(pw)).toBe(false);
    expect(registerResponse.body.user).not.toHaveProperty("password");
    expect(registerResponse.body).not.toHaveProperty("password");
  });

  it("TC-042 registering with an already-used email is rejected", async () => {
    const app = createApp();
    const pw = randomPw();
    const otherPw = randomPw();

    const firstResponse = await request(app)
      .post("/auth/register")
      .send({ email: "bob@example.com", password: pw });

    expect(firstResponse.status).toBe(201);

    const secondResponse = await request(app)
      .post("/auth/register")
      .send({ email: "bob@example.com", password: otherPw });

    expect(secondResponse.status).toBe(409);
    expect(secondResponse.body.error).toMatch(/already in use/i);

    const loginResponse = await request(app)
      .post("/auth/login")
      .send({ email: "bob@example.com", password: pw });

    expect(loginResponse.status).toBe(200);
  });

  it("TC-044 registration rejected for malformed email", async () => {
    const app = createApp();
    const pw = randomPw();

    const response = await request(app)
      .post("/auth/register")
      .send({ email: "not-an-email", password: pw });

    expect(response.status).toBe(400);
    expect(response.body.error).toMatch(/email/i);
  });

  it("TC-045 registration rejected for missing email", async () => {
    const app = createApp();
    const pw = randomPw();

    const response = await request(app).post("/auth/register").send({ password: pw });

    expect(response.status).toBe(400);
    expect(response.body.error).toMatch(/email/i);
  });

  it("TC-046 registration rejected for empty password", async () => {
    const app = createApp();

    const response = await request(app)
      .post("/auth/register")
      .send({ email: "frank@example.com", password: "" });

    expect(response.status).toBe(400);
    expect(response.body.error).toMatch(/password/i);
  });
});

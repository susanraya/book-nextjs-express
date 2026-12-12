/**
 * US-002.3: Sign-in endpoint integration tests.
 *
 * Covers AC-004, AC-005 for POST /auth/login.
 */
import request from "supertest";
import { describe, expect, it } from "vitest";

import { createApp } from "../../src/app.js";

describe("POST /auth/login", () => {
  it("TC-001 Successful sign-in issues a valid session", async () => {
    const app = createApp();

    const registerResponse = await request(app)
      .post("/auth/register")
      .send({ email: "maria.gomez@example.com", password: "Secr3t!2026" });

    expect(registerResponse.status).toBe(201);

    const loginResponse = await request(app)
      .post("/auth/login")
      .send({ email: "maria.gomez@example.com", password: "Secr3t!2026" });

    expect(loginResponse.status).toBe(200);
    expect(typeof loginResponse.body.token).toBe("string");

    const tok = loginResponse.body.token;

    const meResponse = await request(app).get("/me").set("Authorization", `Bearer ${tok}`);

    expect(meResponse.status).toBe(200);
    expect(meResponse.body.email).toBe("maria.gomez@example.com");
  });

  it("TC-003 Wrong password is rejected with a generic message", async () => {
    const app = createApp();

    const registerResponse = await request(app)
      .post("/auth/register")
      .send({ email: "noah.king@example.com", password: "Correct#2026" });

    expect(registerResponse.status).toBe(201);

    const loginResponse = await request(app)
      .post("/auth/login")
      .send({ email: "noah.king@example.com", password: "WrongPass1!" });

    expect(loginResponse.status).not.toBe(200);
    expect(loginResponse.body.token).toBeUndefined();
    expect(loginResponse.body.error).toMatch(/invalid email or password/i);

    const retryResponse = await request(app)
      .post("/auth/login")
      .send({ email: "noah.king@example.com", password: "Correct#2026" });

    expect(retryResponse.status).toBe(200);
    expect(typeof retryResponse.body.token).toBe("string");
  });

  it("TC-004 Unregistered email is rejected with the same generic message", async () => {
    const app = createApp();

    const loginResponse = await request(app)
      .post("/auth/login")
      .send({ email: "ghost@example.com", password: "Anything1!" });

    expect(loginResponse.status).not.toBe(200);
    expect(loginResponse.body.token).toBeUndefined();
    expect(loginResponse.body.error).toMatch(/invalid email or password/i);
  });
});

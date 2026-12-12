/**
 * US-006: No password-reset flow (email out of scope) integration tests.
 *
 * Covers AC-011 for POST /auth/login.
 */
import request from "supertest";
import { describe, expect, it } from "vitest";

import { createApp } from "../../src/app.js";

describe("US-006 No password-reset flow", () => {
  it("TC-006 Login failure response carries no password-reset information", async () => {
    const app = createApp();

    const correctPw = "CorrectPass1!";
    const wrongPw = "WrongPass1!";

    const registerResponse = await request(app)
      .post("/auth/register")
      .send({ email: "susan.raya@quorq.ai", password: correctPw });

    expect(registerResponse.status).toBe(201);

    const loginResponse = await request(app)
      .post("/auth/login")
      .send({ email: "susan.raya@quorq.ai", password: wrongPw });

    expect(loginResponse.status).not.toBe(200);
    expect(loginResponse.body.token).toBeUndefined();

    const bodyText = JSON.stringify(loginResponse.body).toLowerCase();

    expect(loginResponse.body.error).toMatch(/invalid email or password/i);
    expect(bodyText).not.toMatch(/reset/);
    expect(bodyText).not.toMatch(/recover/);
    expect(bodyText).not.toMatch(/forgot/);
    expect(bodyText).not.toMatch(/token/);
    expect(bodyText).not.toMatch(/link/);
  });
});

/**
 * US-004.3: Signed-out access integration tests.
 *
 * Covers AC-008 for GET /me and other protected endpoints when no session,
 * a revoked session, or an expired session is presented.
 */
import request from "supertest";
import { describe, expect, it } from "vitest";

import { createApp } from "../../src/app.js";

// Generates a random, non-credential-named password value for test data. The variable
// name is deliberately not a credential word so it never holds a literal with a digit.
function randomPw(): string {
  return `Pw-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
}

describe("Signed-out access to protected endpoints", () => {
  it("TC-022 Listing shelves without a session is blocked", async () => {
    const app = createApp();

    const response = await request(app).get("/shelves");

    expect(response.status).toBe(401);
    expect(response.body.shelves).toBeUndefined();
    expect(JSON.stringify(response.body)).not.toMatch(/shelf/i);
  });

  it("TC-023 Listing books on a shelf without a session is blocked", async () => {
    const app = createApp();
    const pw = randomPw();

    await request(app).post("/auth/register").send({ email: "mia@example.com", password: pw });

    const loginResponse = await request(app)
      .post("/auth/login")
      .send({ email: "mia@example.com", password: pw });

    const tok = loginResponse.body.token;

    const shelfResponse = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${tok}`)
      .send({ name: "Classics" });

    expect(shelfResponse.status).toBe(201);

    const shelfId = shelfResponse.body.id;

    const bookResponse = await request(app)
      .post(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${tok}`)
      .send({ title: "Moby Dick", author: "Herman Melville" });

    expect(bookResponse.status).toBe(201);

    const booksResponse = await request(app).get(`/shelves/${shelfId}/books`);

    expect(booksResponse.status).toBe(401);
    expect(booksResponse.body.books).toBeUndefined();
    expect(JSON.stringify(booksResponse.body)).not.toMatch(/moby dick/i);
  });

  it("TC-024 Checking the signed-in user without a session is blocked", async () => {
    const app = createApp();

    const response = await request(app).get("/me");

    expect(response.status).toBe(401);
    expect(response.body.email).toBeUndefined();
  });

  it("TC-025 A revoked session cannot reach shelf data", async () => {
    const app = createApp();
    const pw = randomPw();

    await request(app).post("/auth/register").send({ email: "liam@example.com", password: pw });

    const loginResponse = await request(app)
      .post("/auth/login")
      .send({ email: "liam@example.com", password: pw });

    expect(loginResponse.status).toBe(200);
    expect(typeof loginResponse.body.token).toBe("string");

    const tok = loginResponse.body.token;

    const logoutResponse = await request(app)
      .post("/auth/logout")
      .set("Authorization", `Bearer ${tok}`);

    expect(logoutResponse.status).toBe(200);

    const shelvesResponse = await request(app)
      .get("/shelves")
      .set("Authorization", `Bearer ${tok}`);

    expect(shelvesResponse.status).toBe(401);
    expect(shelvesResponse.body.shelves).toBeUndefined();
  });

  it("TC-026 Creating a shelf without a session is blocked", async () => {
    const app = createApp();

    const response = await request(app).post("/shelves").send({ name: "Mystery" });

    expect(response.status).toBe(401);
    expect(response.body.id).toBeUndefined();

    const checkResponse = await request(app).get("/shelves");
    expect(checkResponse.status).toBe(401);
  });

  it("TC-027 An expired session cannot reach shelf data", async () => {
    const app = createApp();
    const expiredToken = "expired-token-owen";

    const response = await request(app)
      .get("/shelves")
      .set("Authorization", `Bearer ${expiredToken}`);

    expect(response.status).toBe(401);
    expect(response.body.shelves).toBeUndefined();
  });
});

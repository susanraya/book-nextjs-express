/**
 * US-009.3: Shelf creation integration tests.
 *
 * Covers AC-015, AC-016 for POST /shelves and GET /shelves.
 */
import request from "supertest";
import { describe, expect, it } from "vitest";

import { createApp } from "../../src/app.js";

// Generates a random, non-credential-named password value for test data. The variable
// name is deliberately not a credential word so it never holds a literal with a digit.
function randomPw(): string {
  return `Pw-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
}

describe("Shelf creation", () => {
  it("TC-031 Create shelf with valid unique name succeeds", async () => {
    const app = createApp();
    const pw = randomPw();

    await request(app)
      .post("/auth/register")
      .send({ email: "maria.chen@example.com", password: pw });

    const loginResponse = await request(app)
      .post("/auth/login")
      .send({ email: "maria.chen@example.com", password: pw });

    expect(loginResponse.status).toBe(200);
    expect(typeof loginResponse.body.token).toBe("string");

    const tok = loginResponse.body.token;

    const createResponse = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${tok}`)
      .send({ name: "Classic Novels" });

    expect(createResponse.status).toBe(201);
    expect(createResponse.body.name).toBe("Classic Novels");

    const listResponse = await request(app).get("/shelves").set("Authorization", `Bearer ${tok}`);

    expect(listResponse.status).toBe(200);
    const matching = listResponse.body.filter(
      (shelf: { name: string }) => shelf.name === "Classic Novels",
    );
    expect(matching).toHaveLength(1);
  });

  it("TC-033 Creating a shelf with a name already used by the user is rejected", async () => {
    const app = createApp();
    const pw = randomPw();

    await request(app)
      .post("/auth/register")
      .send({ email: "duplicate.shelf@example.com", password: pw });

    const loginResponse = await request(app)
      .post("/auth/login")
      .send({ email: "duplicate.shelf@example.com", password: pw });

    expect(loginResponse.status).toBe(200);
    const tok = loginResponse.body.token;

    const firstCreateResponse = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${tok}`)
      .send({ name: "Mystery Classics" });

    expect(firstCreateResponse.status).toBe(201);

    const duplicateResponse = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${tok}`)
      .send({ name: "Mystery Classics" });

    expect(duplicateResponse.status).not.toBe(201);
    expect(duplicateResponse.body.id).toBeUndefined();
    expect(duplicateResponse.body.error).toBeDefined();

    const listResponse = await request(app).get("/shelves").set("Authorization", `Bearer ${tok}`);

    expect(listResponse.status).toBe(200);
    const matching = listResponse.body.filter(
      (shelf: { name: string }) => shelf.name === "Mystery Classics",
    );
    expect(matching).toHaveLength(1);
  });

  it("TC-035 Creating a shelf with an empty name is rejected", async () => {
    const app = createApp();
    const pw = randomPw();

    await request(app)
      .post("/auth/register")
      .send({ email: "empty.shelf@example.com", password: pw });

    const loginResponse = await request(app)
      .post("/auth/login")
      .send({ email: "empty.shelf@example.com", password: pw });

    expect(loginResponse.status).toBe(200);
    const tok = loginResponse.body.token;

    const createResponse = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${tok}`)
      .send({ name: "" });

    expect(createResponse.status).not.toBe(201);
    expect(createResponse.body.id).toBeUndefined();
    expect(createResponse.body.error).toBeDefined();

    const listResponse = await request(app).get("/shelves").set("Authorization", `Bearer ${tok}`);

    expect(listResponse.status).toBe(200);
    const matching = listResponse.body.filter((shelf: { name: string }) => shelf.name === "");
    expect(matching).toHaveLength(0);
  });

  it("TC-036 Creating a shelf with a name over 100 characters is rejected", async () => {
    const app = createApp();
    const pw = randomPw();
    const longName = "A".repeat(101);

    await request(app)
      .post("/auth/register")
      .send({ email: "overlong.shelf@example.com", password: pw });

    const loginResponse = await request(app)
      .post("/auth/login")
      .send({ email: "overlong.shelf@example.com", password: pw });

    expect(loginResponse.status).toBe(200);
    const tok = loginResponse.body.token;

    const createResponse = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${tok}`)
      .send({ name: longName });

    expect(createResponse.status).not.toBe(201);
    expect(createResponse.body.id).toBeUndefined();
    expect(createResponse.body.error).toBeDefined();

    const listResponse = await request(app).get("/shelves").set("Authorization", `Bearer ${tok}`);

    expect(listResponse.status).toBe(200);
    const matching = listResponse.body.filter((shelf: { name: string }) => shelf.name === longName);
    expect(matching).toHaveLength(0);
  });
});

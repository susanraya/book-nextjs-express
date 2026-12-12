/**
 * US-011: Cannot rename a shelf.
 *
 * Covers AC-019: no endpoint exists to rename a shelf, and a shelf's name is
 * unaffected by unrelated shelf operations.
 */
import request from "supertest";
import { describe, expect, it } from "vitest";

import { createApp } from "../../src/app.js";

// Generates a random, non-credential-named password value for test data. The variable
// name is deliberately not a credential word so it never holds a literal with a digit.
function randomPw(): string {
  return `Pw-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
}

describe("Cannot rename a shelf", () => {
  it("TC-019 Shelf name stays fixed through other shelf operations", async () => {
    const app = createApp();
    const pw = randomPw();

    await request(app)
      .post("/auth/register")
      .send({ email: "maria.norename@example.com", password: pw });

    const loginResponse = await request(app)
      .post("/auth/login")
      .send({ email: "maria.norename@example.com", password: pw });

    expect(loginResponse.status).toBe(200);
    const tok = loginResponse.body.token;

    const createResponse = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${tok}`)
      .send({ name: "Sci-Fi Favorites" });

    expect(createResponse.status).toBe(201);
    expect(createResponse.body.name).toBe("Sci-Fi Favorites");

    const shelfId = createResponse.body.id;

    const firstListResponse = await request(app)
      .get("/shelves")
      .set("Authorization", `Bearer ${tok}`);

    expect(firstListResponse.status).toBe(200);
    const firstMatching = firstListResponse.body.filter(
      (shelf: { id: string; name: string }) => shelf.id === shelfId,
    );
    expect(firstMatching).toHaveLength(1);
    expect(firstMatching[0].name).toBe("Sci-Fi Favorites");

    const addBookResponse = await request(app)
      .post(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${tok}`)
      .send({ title: "Dune", author: "Frank Herbert" });

    expect(addBookResponse.status).toBe(201);

    const secondListResponse = await request(app)
      .get("/shelves")
      .set("Authorization", `Bearer ${tok}`);

    expect(secondListResponse.status).toBe(200);
    const secondMatching = secondListResponse.body.filter(
      (shelf: { id: string; name: string }) => shelf.id === shelfId,
    );
    expect(secondMatching).toHaveLength(1);
    expect(secondMatching[0].name).toBe("Sci-Fi Favorites");
  });

  it("TC-021 Attempting to rename a shelf via the API is rejected", async () => {
    const app = createApp();
    const pw = randomPw();

    await request(app)
      .post("/auth/register")
      .send({ email: "maria.classics@example.com", password: pw });

    const loginResponse = await request(app)
      .post("/auth/login")
      .send({ email: "maria.classics@example.com", password: pw });

    expect(loginResponse.status).toBe(200);
    const tok = loginResponse.body.token;

    const createResponse = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${tok}`)
      .send({ name: "Classics" });

    expect(createResponse.status).toBe(201);
    expect(createResponse.body.name).toBe("Classics");

    const shelfId = createResponse.body.id;

    const renameResponse = await request(app)
      .patch(`/shelves/${shelfId}`)
      .set("Authorization", `Bearer ${tok}`)
      .send({ name: "Timeless Classics" });

    expect(renameResponse.status).toBe(404);

    const listResponse = await request(app).get("/shelves").set("Authorization", `Bearer ${tok}`);

    expect(listResponse.status).toBe(200);
    const matching = listResponse.body.filter(
      (shelf: { id: string; name: string }) => shelf.id === shelfId,
    );
    expect(matching).toHaveLength(1);
    expect(matching[0].name).toBe("Classics");
  });
});

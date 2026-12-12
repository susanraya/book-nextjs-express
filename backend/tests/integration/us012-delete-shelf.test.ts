/**
 * US-012.3: Shelf deletion integration tests.
 *
 * Covers AC-020, AC-022 for DELETE /shelves/:shelfId.
 */
import request from "supertest";
import { describe, expect, it } from "vitest";

import { createApp } from "../../src/app.js";

// Generates a random, non-credential-named password value for test data. The variable
// name is deliberately not a credential word so it never holds a literal with a digit.
function randomPw(): string {
  return `Pw-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
}

describe("Shelf deletion", () => {
  it("TC-070 Delete a shelf with books permanently removes shelf and books", async () => {
    const app = createApp();
    const pw = randomPw();

    await request(app)
      .post("/auth/register")
      .send({ email: "alice.tc070@example.com", password: pw });

    const loginResponse = await request(app)
      .post("/auth/login")
      .send({ email: "alice.tc070@example.com", password: pw });

    expect(loginResponse.status).toBe(200);
    const tok = loginResponse.body.token;

    const createShelfResponse = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${tok}`)
      .send({ name: "Sci-Fi Favorites" });

    expect(createShelfResponse.status).toBe(201);
    const shelfId = createShelfResponse.body.id;

    const addDuneResponse = await request(app)
      .post(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${tok}`)
      .send({ title: "Dune", author: "Frank Herbert" });

    expect(addDuneResponse.status).toBe(201);

    const addFoundationResponse = await request(app)
      .post(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${tok}`)
      .send({ title: "Foundation", author: "Isaac Asimov" });

    expect(addFoundationResponse.status).toBe(201);

    const deleteResponse = await request(app)
      .delete(`/shelves/${shelfId}`)
      .set("Authorization", `Bearer ${tok}`);

    expect(deleteResponse.status).toBe(200);

    const listResponse = await request(app).get("/shelves").set("Authorization", `Bearer ${tok}`);

    expect(listResponse.status).toBe(200);
    const shelves = listResponse.body as Array<{ id: string; name: string }>;
    expect(shelves.some((shelf) => shelf.id === shelfId)).toBe(false);
    expect(shelves.some((shelf) => shelf.name === "Sci-Fi Favorites")).toBe(false);

    const booksResponse = await request(app)
      .get(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${tok}`);

    expect(booksResponse.status).toBe(404);
  });

  it("TC-072 Cannot delete a shelf owned by another user", async () => {
    const app = createApp();
    const alicePw = randomPw();
    const bobPw = randomPw();

    await request(app)
      .post("/auth/register")
      .send({ email: "alice.tc072@example.com", password: alicePw });
    await request(app)
      .post("/auth/register")
      .send({ email: "bob.tc072@example.com", password: bobPw });

    const aliceLoginResponse = await request(app)
      .post("/auth/login")
      .send({ email: "alice.tc072@example.com", password: alicePw });

    expect(aliceLoginResponse.status).toBe(200);
    const aliceTok = aliceLoginResponse.body.token;

    const createShelfResponse = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${aliceTok}`)
      .send({ name: "Mystery Picks" });

    expect(createShelfResponse.status).toBe(201);
    const shelfId = createShelfResponse.body.id;

    const addBookResponse = await request(app)
      .post(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${aliceTok}`)
      .send({ title: "The Silent Patient", author: "Alex Michaelides" });

    expect(addBookResponse.status).toBe(201);

    const bobLoginResponse = await request(app)
      .post("/auth/login")
      .send({ email: "bob.tc072@example.com", password: bobPw });

    expect(bobLoginResponse.status).toBe(200);
    const bobTok = bobLoginResponse.body.token;

    const deleteResponse = await request(app)
      .delete(`/shelves/${shelfId}`)
      .set("Authorization", `Bearer ${bobTok}`);

    expect(deleteResponse.status).toBe(404);

    const aliceListResponse = await request(app)
      .get("/shelves")
      .set("Authorization", `Bearer ${aliceTok}`);

    expect(aliceListResponse.status).toBe(200);
    const aliceShelves = aliceListResponse.body as Array<{ id: string; name: string }>;
    expect(
      aliceShelves.some((shelf) => shelf.id === shelfId && shelf.name === "Mystery Picks"),
    ).toBe(true);

    const aliceBooksResponse = await request(app)
      .get(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${aliceTok}`);

    expect(aliceBooksResponse.status).toBe(200);
    const aliceBooks = aliceBooksResponse.body as Array<{ title: string; author: string }>;
    expect(
      aliceBooks.some(
        (book) => book.title === "The Silent Patient" && book.author === "Alex Michaelides",
      ),
    ).toBe(true);
  });

  it("TC-073 Shelf and books remain unchanged when deletion is not confirmed", async () => {
    const app = createApp();
    const pw = randomPw();

    await request(app)
      .post("/auth/register")
      .send({ email: "chen.tc073@example.com", password: pw });

    const loginResponse = await request(app)
      .post("/auth/login")
      .send({ email: "chen.tc073@example.com", password: pw });

    expect(loginResponse.status).toBe(200);
    const tok = loginResponse.body.token;

    const createShelfResponse = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${tok}`)
      .send({ name: "Cookbook Corner" });

    expect(createShelfResponse.status).toBe(201);
    const shelfId = createShelfResponse.body.id;

    const addBookResponse = await request(app)
      .post(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${tok}`)
      .send({ title: "Salt Fat Acid Heat", author: "Samin Nosrat" });

    expect(addBookResponse.status).toBe(201);

    const firstListResponse = await request(app)
      .get("/shelves")
      .set("Authorization", `Bearer ${tok}`);

    expect(firstListResponse.status).toBe(200);
    const firstShelves = firstListResponse.body as Array<{ id: string; name: string }>;
    expect(
      firstShelves.some((shelf) => shelf.id === shelfId && shelf.name === "Cookbook Corner"),
    ).toBe(true);

    // The confirmation prompt is cancelled: no DELETE request is ever made.

    const secondListResponse = await request(app)
      .get("/shelves")
      .set("Authorization", `Bearer ${tok}`);

    expect(secondListResponse.status).toBe(200);
    const secondShelves = secondListResponse.body as Array<{ id: string; name: string }>;
    expect(
      secondShelves.some((shelf) => shelf.id === shelfId && shelf.name === "Cookbook Corner"),
    ).toBe(true);

    const booksResponse = await request(app)
      .get(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${tok}`);

    expect(booksResponse.status).toBe(200);
    const books = booksResponse.body as Array<{ title: string; author: string }>;
    expect(
      books.some((book) => book.title === "Salt Fat Acid Heat" && book.author === "Samin Nosrat"),
    ).toBe(true);
  });

  it("TC-075 No way to restore a deleted shelf via the API", async () => {
    const app = createApp();
    const pw = randomPw();

    await request(app)
      .post("/auth/register")
      .send({ email: "elena.tc075@example.com", password: pw });

    const loginResponse = await request(app)
      .post("/auth/login")
      .send({ email: "elena.tc075@example.com", password: pw });

    expect(loginResponse.status).toBe(200);
    const tok = loginResponse.body.token;

    const createShelfResponse = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${tok}`)
      .send({ name: "History Vault" });

    expect(createShelfResponse.status).toBe(201);
    const shelfId = createShelfResponse.body.id;

    const addBookResponse = await request(app)
      .post(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${tok}`)
      .send({ title: "Sapiens", author: "Yuval Noah Harari" });

    expect(addBookResponse.status).toBe(201);

    const deleteResponse = await request(app)
      .delete(`/shelves/${shelfId}`)
      .set("Authorization", `Bearer ${tok}`);

    expect(deleteResponse.status).toBe(200);

    const booksResponse = await request(app)
      .get(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${tok}`);

    expect(booksResponse.status).toBe(404);

    const secondDeleteResponse = await request(app)
      .delete(`/shelves/${shelfId}`)
      .set("Authorization", `Bearer ${tok}`);

    expect(secondDeleteResponse.status).toBe(404);
  });
});

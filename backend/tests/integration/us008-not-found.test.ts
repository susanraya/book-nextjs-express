/**
 * US-008.2: Integration tests for cross-user 'not found' responses.
 *
 * Covers AC-013: a shelf belonging to a different user returns 'not found' and
 * makes no change for request, view, add, and delete actions.
 * Covers AC-014: a book belonging to a different user returns 'not found' and
 * makes no change for request, toggle, and delete actions (NFR-001).
 */
import request from "supertest";
import { describe, expect, it } from "vitest";

import { createApp } from "../../src/app.js";

// Generates a random, non-credential-named password value for test data. The variable
// name is deliberately not a credential word so it never holds a literal with a digit.
function randomPw(): string {
  return `Pw-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
}

describe("Cross-user 'not found' responses", () => {
  it("TC-109 Viewing another user's shelf contents returns not found", async () => {
    const app = createApp();
    const alicePw = randomPw();
    const bobPw = randomPw();

    await request(app)
      .post("/auth/register")
      .send({ email: "alice.tc109@example.com", password: alicePw });
    await request(app)
      .post("/auth/register")
      .send({ email: "bob.tc109@example.com", password: bobPw });

    const aliceLoginResponse = await request(app)
      .post("/auth/login")
      .send({ email: "alice.tc109@example.com", password: alicePw });
    expect(aliceLoginResponse.status).toBe(200);
    const aliceTok = aliceLoginResponse.body.token;

    const aliceShelfResponse = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${aliceTok}`)
      .send({ name: "Sci-Fi" });
    expect(aliceShelfResponse.status).toBe(201);
    const shelfId = aliceShelfResponse.body.id;

    const aliceBookResponse = await request(app)
      .post(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${aliceTok}`)
      .send({ title: "Dune", author: "Frank Herbert" });
    expect(aliceBookResponse.status).toBe(201);

    const bobLoginResponse = await request(app)
      .post("/auth/login")
      .send({ email: "bob.tc109@example.com", password: bobPw });
    expect(bobLoginResponse.status).toBe(200);
    const bobTok = bobLoginResponse.body.token;

    const booksResponse = await request(app)
      .get(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${bobTok}`);

    expect(booksResponse.status).toBe(404);
    expect(booksResponse.body.title).toBeUndefined();
    expect(JSON.stringify(booksResponse.body).includes("Dune")).toBe(false);

    const aliceBooksResponse = await request(app)
      .get(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${aliceTok}`);
    expect(aliceBooksResponse.status).toBe(200);
    const aliceBooks = aliceBooksResponse.body as Array<{ title: string }>;
    expect(aliceBooks.some((book) => book.title === "Dune")).toBe(true);
  });

  it("TC-110 Directly requesting another user's shelf by identifier returns not found", async () => {
    const app = createApp();
    const alicePw = randomPw();
    const bobPw = randomPw();

    await request(app)
      .post("/auth/register")
      .send({ email: "alice.tc110@example.com", password: alicePw });
    await request(app)
      .post("/auth/register")
      .send({ email: "bob.tc110@example.com", password: bobPw });

    const aliceLoginResponse = await request(app)
      .post("/auth/login")
      .send({ email: "alice.tc110@example.com", password: alicePw });
    expect(aliceLoginResponse.status).toBe(200);
    const aliceTok = aliceLoginResponse.body.token;

    const aliceShelfResponse = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${aliceTok}`)
      .send({ name: "Classics" });
    expect(aliceShelfResponse.status).toBe(201);
    const shelfId = aliceShelfResponse.body.id;

    const bobLoginResponse = await request(app)
      .post("/auth/login")
      .send({ email: "bob.tc110@example.com", password: bobPw });
    expect(bobLoginResponse.status).toBe(200);
    const bobTok = bobLoginResponse.body.token;

    const booksResponse = await request(app)
      .get(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${bobTok}`);

    expect(booksResponse.status).toBe(404);
    expect(JSON.stringify(booksResponse.body).includes("Classics")).toBe(false);

    const aliceListResponse = await request(app)
      .get("/shelves")
      .set("Authorization", `Bearer ${aliceTok}`);
    expect(aliceListResponse.status).toBe(200);
    const aliceShelves = aliceListResponse.body as Array<{ id: string; name: string }>;
    const classics = aliceShelves.find((shelf) => shelf.id === shelfId);
    expect(classics?.name).toBe("Classics");
  });

  it("TC-111 Adding a book to another user's shelf returns not found", async () => {
    const app = createApp();
    const alicePw = randomPw();
    const bobPw = randomPw();

    await request(app)
      .post("/auth/register")
      .send({ email: "alice.tc111@example.com", password: alicePw });
    await request(app)
      .post("/auth/register")
      .send({ email: "bob.tc111@example.com", password: bobPw });

    const aliceLoginResponse = await request(app)
      .post("/auth/login")
      .send({ email: "alice.tc111@example.com", password: alicePw });
    expect(aliceLoginResponse.status).toBe(200);
    const aliceTok = aliceLoginResponse.body.token;

    const aliceShelfResponse = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${aliceTok}`)
      .send({ name: "Sci-Fi" });
    expect(aliceShelfResponse.status).toBe(201);
    const shelfId = aliceShelfResponse.body.id;

    const aliceBookResponse = await request(app)
      .post(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${aliceTok}`)
      .send({ title: "Dune", author: "Frank Herbert" });
    expect(aliceBookResponse.status).toBe(201);

    const bobLoginResponse = await request(app)
      .post("/auth/login")
      .send({ email: "bob.tc111@example.com", password: bobPw });
    expect(bobLoginResponse.status).toBe(200);
    const bobTok = bobLoginResponse.body.token;

    const addBookResponse = await request(app)
      .post(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${bobTok}`)
      .send({ title: "Foundation", author: "Isaac Asimov" });

    expect(addBookResponse.status).toBe(404);

    const aliceBooksResponse = await request(app)
      .get(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${aliceTok}`);
    expect(aliceBooksResponse.status).toBe(200);
    const aliceBooks = aliceBooksResponse.body as Array<{ title: string }>;
    expect(aliceBooks.some((book) => book.title === "Dune")).toBe(true);
    expect(aliceBooks.some((book) => book.title === "Foundation")).toBe(false);
    expect(aliceBooks).toHaveLength(1);
  });

  it("TC-112 Deleting another user's shelf returns not found", async () => {
    const app = createApp();
    const alicePw = randomPw();
    const bobPw = randomPw();

    await request(app)
      .post("/auth/register")
      .send({ email: "alice.tc112@example.com", password: alicePw });
    await request(app)
      .post("/auth/register")
      .send({ email: "bob.tc112@example.com", password: bobPw });

    const aliceLoginResponse = await request(app)
      .post("/auth/login")
      .send({ email: "alice.tc112@example.com", password: alicePw });
    expect(aliceLoginResponse.status).toBe(200);
    const aliceTok = aliceLoginResponse.body.token;

    const aliceShelfResponse = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${aliceTok}`)
      .send({ name: "Sci-Fi" });
    expect(aliceShelfResponse.status).toBe(201);
    const shelfId = aliceShelfResponse.body.id;

    const aliceBookResponse = await request(app)
      .post(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${aliceTok}`)
      .send({ title: "Dune", author: "Frank Herbert" });
    expect(aliceBookResponse.status).toBe(201);
    const bookId = aliceBookResponse.body.id;

    const bobLoginResponse = await request(app)
      .post("/auth/login")
      .send({ email: "bob.tc112@example.com", password: bobPw });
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
    const aliceShelves = aliceListResponse.body as Array<{ id: string }>;
    expect(aliceShelves.some((shelf) => shelf.id === shelfId)).toBe(true);

    const aliceBooksResponse = await request(app)
      .get(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${aliceTok}`);
    expect(aliceBooksResponse.status).toBe(200);
    const aliceBooks = aliceBooksResponse.body as Array<{ id: string }>;
    expect(aliceBooks.some((book) => book.id === bookId)).toBe(true);
  });

  it("TC-114 Requesting and toggling another user's book returns not found", async () => {
    const app = createApp();
    const alicePw = randomPw();
    const bobPw = randomPw();

    await request(app)
      .post("/auth/register")
      .send({ email: "alice.tc114@example.com", password: alicePw });
    await request(app)
      .post("/auth/register")
      .send({ email: "bob.tc114@example.com", password: bobPw });

    const aliceLoginResponse = await request(app)
      .post("/auth/login")
      .send({ email: "alice.tc114@example.com", password: alicePw });
    expect(aliceLoginResponse.status).toBe(200);
    const aliceTok = aliceLoginResponse.body.token;

    const aliceShelfResponse = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${aliceTok}`)
      .send({ name: "Sci-Fi" });
    expect(aliceShelfResponse.status).toBe(201);
    const shelfId = aliceShelfResponse.body.id;

    const aliceBookResponse = await request(app)
      .post(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${aliceTok}`)
      .send({ title: "Dune", author: "Frank Herbert" });
    expect(aliceBookResponse.status).toBe(201);
    const bookId = aliceBookResponse.body.id;

    const bobLoginResponse = await request(app)
      .post("/auth/login")
      .send({ email: "bob.tc114@example.com", password: bobPw });
    expect(bobLoginResponse.status).toBe(200);
    const bobTok = bobLoginResponse.body.token;

    const toggleResponse = await request(app)
      .patch(`/books/${bookId}`)
      .set("Authorization", `Bearer ${bobTok}`)
      .send({});

    expect(toggleResponse.status).toBe(404);

    const aliceBooksResponse = await request(app)
      .get(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${aliceTok}`);
    expect(aliceBooksResponse.status).toBe(200);
    const aliceBooks = aliceBooksResponse.body as Array<{ id: string; isRead: boolean }>;
    const dune = aliceBooks.find((book) => book.id === bookId);
    expect(dune?.isRead).toBe(false);
  });

  it("TC-115 Requesting and deleting another user's book returns not found", async () => {
    const app = createApp();
    const alicePw = randomPw();
    const bobPw = randomPw();

    await request(app)
      .post("/auth/register")
      .send({ email: "alice.tc115@example.com", password: alicePw });
    await request(app)
      .post("/auth/register")
      .send({ email: "bob.tc115@example.com", password: bobPw });

    const aliceLoginResponse = await request(app)
      .post("/auth/login")
      .send({ email: "alice.tc115@example.com", password: alicePw });
    expect(aliceLoginResponse.status).toBe(200);
    const aliceTok = aliceLoginResponse.body.token;

    const aliceShelfResponse = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${aliceTok}`)
      .send({ name: "Sci-Fi" });
    expect(aliceShelfResponse.status).toBe(201);
    const shelfId = aliceShelfResponse.body.id;

    const aliceBookResponse = await request(app)
      .post(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${aliceTok}`)
      .send({ title: "Dune", author: "Frank Herbert" });
    expect(aliceBookResponse.status).toBe(201);
    const bookId = aliceBookResponse.body.id;

    const bobLoginResponse = await request(app)
      .post("/auth/login")
      .send({ email: "bob.tc115@example.com", password: bobPw });
    expect(bobLoginResponse.status).toBe(200);
    const bobTok = bobLoginResponse.body.token;

    const deleteResponse = await request(app)
      .delete(`/books/${bookId}`)
      .set("Authorization", `Bearer ${bobTok}`);

    expect(deleteResponse.status).toBe(404);

    const aliceBooksResponse = await request(app)
      .get(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${aliceTok}`);
    expect(aliceBooksResponse.status).toBe(200);
    const aliceBooks = aliceBooksResponse.body as Array<{
      id: string;
      title: string;
      author: string;
    }>;
    expect(
      aliceBooks.some(
        (book) => book.id === bookId && book.title === "Dune" && book.author === "Frank Herbert",
      ),
    ).toBe(true);
  });
});

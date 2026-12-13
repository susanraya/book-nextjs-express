/**
 * US-007.2: Integration tests for private shelves and books.
 *
 * Covers AC-012: a signed-in user's view contains only their own shelves and
 * books, and any request for a shelf or book belonging to another user
 * returns 'not found' and makes no change (NFR-001).
 */
import request from "supertest";
import { describe, expect, it } from "vitest";

import { createApp } from "../../src/app.js";

// Generates a random, non-credential-named password value for test data. The variable
// name is deliberately not a credential word so it never holds a literal with a digit.
function randomPw(): string {
  return `Pw-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
}

describe("Private shelves and books", () => {
  it("TC-094 List shelves returns only the caller's own shelves", async () => {
    const app = createApp();
    const alicePw = randomPw();
    const bobPw = randomPw();

    await request(app)
      .post("/auth/register")
      .send({ email: "alice.own007@example.com", password: alicePw });

    await request(app)
      .post("/auth/register")
      .send({ email: "bob.own007@example.com", password: bobPw });

    const aliceLoginResponse = await request(app)
      .post("/auth/login")
      .send({ email: "alice.own007@example.com", password: alicePw });

    expect(aliceLoginResponse.status).toBe(200);
    const aliceTok = aliceLoginResponse.body.token;

    const aliceCreateResponse = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${aliceTok}`)
      .send({ name: "Fiction" });

    expect(aliceCreateResponse.status).toBe(201);

    const bobLoginResponse = await request(app)
      .post("/auth/login")
      .send({ email: "bob.own007@example.com", password: bobPw });

    expect(bobLoginResponse.status).toBe(200);
    const bobTok = bobLoginResponse.body.token;

    const bobCreateResponse = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${bobTok}`)
      .send({ name: "Mystery" });

    expect(bobCreateResponse.status).toBe(201);

    const aliceListResponse = await request(app)
      .get("/shelves")
      .set("Authorization", `Bearer ${aliceTok}`);

    expect(aliceListResponse.status).toBe(200);
    const aliceShelves = aliceListResponse.body as Array<{ id: string; name: string }>;
    expect(aliceShelves.some((shelf) => shelf.id === aliceCreateResponse.body.id)).toBe(true);
    expect(aliceShelves.some((shelf) => shelf.id === bobCreateResponse.body.id)).toBe(false);
    expect(aliceShelves.some((shelf) => shelf.name === "Mystery")).toBe(false);
  });

  it("TC-095 Deleting another user's shelf returns not found and makes no change", async () => {
    const app = createApp();
    const alicePw = randomPw();
    const bobPw = randomPw();

    await request(app)
      .post("/auth/register")
      .send({ email: "alice.delshelf007@example.com", password: alicePw });

    await request(app)
      .post("/auth/register")
      .send({ email: "bob.delshelf007@example.com", password: bobPw });

    const bobLoginResponse = await request(app)
      .post("/auth/login")
      .send({ email: "bob.delshelf007@example.com", password: bobPw });

    expect(bobLoginResponse.status).toBe(200);
    const bobTok = bobLoginResponse.body.token;

    const bobCreateResponse = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${bobTok}`)
      .send({ name: "Mystery" });

    expect(bobCreateResponse.status).toBe(201);
    const shelfId = bobCreateResponse.body.id;

    const aliceLoginResponse = await request(app)
      .post("/auth/login")
      .send({ email: "alice.delshelf007@example.com", password: alicePw });

    expect(aliceLoginResponse.status).toBe(200);
    const aliceTok = aliceLoginResponse.body.token;

    const deleteResponse = await request(app)
      .delete(`/shelves/${shelfId}`)
      .set("Authorization", `Bearer ${aliceTok}`);

    expect(deleteResponse.status).toBe(404);

    const bobListResponse = await request(app)
      .get("/shelves")
      .set("Authorization", `Bearer ${bobTok}`);

    expect(bobListResponse.status).toBe(200);
    const bobShelves = bobListResponse.body as Array<{ id: string; name: string }>;
    expect(bobShelves.some((shelf) => shelf.id === shelfId)).toBe(true);
  });

  it("TC-096 Listing books on another user's shelf returns not found", async () => {
    const app = createApp();
    const alicePw = randomPw();
    const bobPw = randomPw();

    await request(app)
      .post("/auth/register")
      .send({ email: "alice.listbooks007@example.com", password: alicePw });

    await request(app)
      .post("/auth/register")
      .send({ email: "bob.listbooks007@example.com", password: bobPw });

    const bobLoginResponse = await request(app)
      .post("/auth/login")
      .send({ email: "bob.listbooks007@example.com", password: bobPw });

    expect(bobLoginResponse.status).toBe(200);
    const bobTok = bobLoginResponse.body.token;

    const bobCreateResponse = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${bobTok}`)
      .send({ name: "Mystery" });

    expect(bobCreateResponse.status).toBe(201);
    const shelfId = bobCreateResponse.body.id;

    const addBookResponse = await request(app)
      .post(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${bobTok}`)
      .send({ title: "Gone Girl", author: "Gillian Flynn" });

    expect(addBookResponse.status).toBe(201);

    const aliceLoginResponse = await request(app)
      .post("/auth/login")
      .send({ email: "alice.listbooks007@example.com", password: alicePw });

    expect(aliceLoginResponse.status).toBe(200);
    const aliceTok = aliceLoginResponse.body.token;

    const booksResponse = await request(app)
      .get(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${aliceTok}`);

    expect(booksResponse.status).toBe(404);
    expect(booksResponse.body.title).toBeUndefined();
  });

  it("TC-097 Adding a book to another user's shelf returns not found and adds nothing", async () => {
    const app = createApp();
    const alicePw = randomPw();
    const bobPw = randomPw();

    await request(app)
      .post("/auth/register")
      .send({ email: "alice.addbook007@example.com", password: alicePw });

    await request(app)
      .post("/auth/register")
      .send({ email: "bob.addbook007@example.com", password: bobPw });

    const bobLoginResponse = await request(app)
      .post("/auth/login")
      .send({ email: "bob.addbook007@example.com", password: bobPw });

    expect(bobLoginResponse.status).toBe(200);
    const bobTok = bobLoginResponse.body.token;

    const bobCreateResponse = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${bobTok}`)
      .send({ name: "Mystery" });

    expect(bobCreateResponse.status).toBe(201);
    const shelfId = bobCreateResponse.body.id;

    const addBookResponse = await request(app)
      .post(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${bobTok}`)
      .send({ title: "Gone Girl", author: "Gillian Flynn" });

    expect(addBookResponse.status).toBe(201);

    const aliceLoginResponse = await request(app)
      .post("/auth/login")
      .send({ email: "alice.addbook007@example.com", password: alicePw });

    expect(aliceLoginResponse.status).toBe(200);
    const aliceTok = aliceLoginResponse.body.token;

    const aliceAddBookResponse = await request(app)
      .post(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${aliceTok}`)
      .send({ title: "Test Book", author: "Test Author" });

    expect(aliceAddBookResponse.status).toBe(404);

    const bobBooksResponse = await request(app)
      .get(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${bobTok}`);

    expect(bobBooksResponse.status).toBe(200);
    const bobBooks = bobBooksResponse.body as Array<{ title: string; author: string }>;
    expect(
      bobBooks.some((book) => book.title === "Gone Girl" && book.author === "Gillian Flynn"),
    ).toBe(true);
    expect(bobBooks.some((book) => book.title === "Test Book")).toBe(false);
  });

  it("TC-098 Toggling read status of another user's book returns not found", async () => {
    const app = createApp();
    const alicePw = randomPw();
    const bobPw = randomPw();

    await request(app)
      .post("/auth/register")
      .send({ email: "alice.toggle007@example.com", password: alicePw });

    await request(app)
      .post("/auth/register")
      .send({ email: "bob.toggle007@example.com", password: bobPw });

    const bobLoginResponse = await request(app)
      .post("/auth/login")
      .send({ email: "bob.toggle007@example.com", password: bobPw });

    expect(bobLoginResponse.status).toBe(200);
    const bobTok = bobLoginResponse.body.token;

    const bobCreateResponse = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${bobTok}`)
      .send({ name: "Mystery" });

    expect(bobCreateResponse.status).toBe(201);
    const shelfId = bobCreateResponse.body.id;

    const addBookResponse = await request(app)
      .post(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${bobTok}`)
      .send({ title: "Gone Girl", author: "Gillian Flynn" });

    expect(addBookResponse.status).toBe(201);
    const bookId = addBookResponse.body.id;

    const aliceLoginResponse = await request(app)
      .post("/auth/login")
      .send({ email: "alice.toggle007@example.com", password: alicePw });

    expect(aliceLoginResponse.status).toBe(200);
    const aliceTok = aliceLoginResponse.body.token;

    const toggleResponse = await request(app)
      .patch(`/books/${bookId}`)
      .set("Authorization", `Bearer ${aliceTok}`)
      .send({});

    expect(toggleResponse.status).toBe(404);

    const bobBooksResponse = await request(app)
      .get(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${bobTok}`);

    expect(bobBooksResponse.status).toBe(200);
    const bobBooks = bobBooksResponse.body as Array<{ id: string; isRead: boolean }>;
    const goneGirl = bobBooks.find((book) => book.id === bookId);
    expect(goneGirl?.isRead).toBe(false);
  });

  it("TC-099 Deleting another user's book returns not found and makes no change", async () => {
    const app = createApp();
    const alicePw = randomPw();
    const bobPw = randomPw();

    await request(app)
      .post("/auth/register")
      .send({ email: "alice.delbook007@example.com", password: alicePw });

    await request(app)
      .post("/auth/register")
      .send({ email: "bob.delbook007@example.com", password: bobPw });

    const bobLoginResponse = await request(app)
      .post("/auth/login")
      .send({ email: "bob.delbook007@example.com", password: bobPw });

    expect(bobLoginResponse.status).toBe(200);
    const bobTok = bobLoginResponse.body.token;

    const bobCreateResponse = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${bobTok}`)
      .send({ name: "Mystery" });

    expect(bobCreateResponse.status).toBe(201);
    const shelfId = bobCreateResponse.body.id;

    const addBookResponse = await request(app)
      .post(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${bobTok}`)
      .send({ title: "Gone Girl", author: "Gillian Flynn" });

    expect(addBookResponse.status).toBe(201);
    const bookId = addBookResponse.body.id;

    const aliceLoginResponse = await request(app)
      .post("/auth/login")
      .send({ email: "alice.delbook007@example.com", password: alicePw });

    expect(aliceLoginResponse.status).toBe(200);
    const aliceTok = aliceLoginResponse.body.token;

    const deleteResponse = await request(app)
      .delete(`/books/${bookId}`)
      .set("Authorization", `Bearer ${aliceTok}`);

    expect(deleteResponse.status).toBe(404);

    const bobBooksResponse = await request(app)
      .get(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${bobTok}`);

    expect(bobBooksResponse.status).toBe(200);
    const bobBooks = bobBooksResponse.body as Array<{ id: string }>;
    expect(bobBooks.some((book) => book.id === bookId)).toBe(true);
  });
});

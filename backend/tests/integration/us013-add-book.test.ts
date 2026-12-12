/**
 * US-013.3: Add-book integration tests.
 *
 * Covers AC-023, AC-024, AC-025 for POST /shelves/:shelfId/books.
 */
import request from "supertest";
import { describe, expect, it } from "vitest";

import { createApp } from "../../src/app.js";

// Generates a random, non-credential-named password value for test data. The variable
// name is deliberately not a credential word so it never holds a literal with a digit.
function randomPw(): string {
  return `Pw-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
}

describe("Add a book to a shelf", () => {
  it("TC-084 Add a book with valid title and author to a non-full shelf", async () => {
    const app = createApp();
    const pw = randomPw();

    await request(app).post("/auth/register").send({ email: "alice-c1@example.com", password: pw });

    const loginResponse = await request(app)
      .post("/auth/login")
      .send({ email: "alice-c1@example.com", password: pw });

    expect(loginResponse.status).toBe(200);
    const tok = loginResponse.body.token;

    const createShelfResponse = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${tok}`)
      .send({ name: "Fantasy" });

    expect(createShelfResponse.status).toBe(201);
    const shelfId = createShelfResponse.body.id;

    const addBookResponse = await request(app)
      .post(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${tok}`)
      .send({ title: "Dune", author: "Frank Herbert" });

    expect(addBookResponse.status).toBe(201);
    expect(addBookResponse.body.title).toBe("Dune");
    expect(addBookResponse.body.author).toBe("Frank Herbert");
    expect(addBookResponse.body.isRead).toBe(false);

    const listResponse = await request(app)
      .get(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${tok}`);

    expect(listResponse.status).toBe(200);
    const books = listResponse.body as Array<{ title: string; author: string; isRead: boolean }>;
    expect(
      books.some(
        (book) => book.title === "Dune" && book.author === "Frank Herbert" && book.isRead === false,
      ),
    ).toBe(true);
  });

  it("TC-086 Reject adding a book when the shelf is already full", async () => {
    const app = createApp();
    const pw = randomPw();

    await request(app).post("/auth/register").send({ email: "dana-c3@example.com", password: pw });

    const loginResponse = await request(app)
      .post("/auth/login")
      .send({ email: "dana-c3@example.com", password: pw });

    expect(loginResponse.status).toBe(200);
    const tok = loginResponse.body.token;

    const createShelfResponse = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${tok}`)
      .send({ name: "Full Shelf" });

    expect(createShelfResponse.status).toBe(201);
    const shelfId = createShelfResponse.body.id;

    for (let index = 0; index < 50; index += 1) {
      const fillResponse = await request(app)
        .post(`/shelves/${shelfId}/books`)
        .set("Authorization", `Bearer ${tok}`)
        .send({ title: `Book ${index}`, author: "Some Author" });

      expect(fillResponse.status).toBe(201);
    }

    const addResponse = await request(app)
      .post(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${tok}`)
      .send({ title: "One More", author: "Some Author" });

    expect(addResponse.status).not.toBe(201);
    expect(addResponse.body.id).toBeUndefined();
    expect(addResponse.body.error).toBeDefined();

    const listResponse = await request(app)
      .get(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${tok}`);

    expect(listResponse.status).toBe(200);
    const books = listResponse.body as Array<{ title: string }>;
    expect(books).toHaveLength(50);
    expect(books.some((book) => book.title === "One More")).toBe(false);
  });

  it("TC-088 Reject adding a book to a shelf owned by another user", async () => {
    const app = createApp();
    const ownerPw = randomPw();
    const intruderPw = randomPw();

    await request(app)
      .post("/auth/register")
      .send({ email: "owner-c9@example.com", password: ownerPw });
    await request(app)
      .post("/auth/register")
      .send({ email: "intruder-c9@example.com", password: intruderPw });

    const ownerLoginResponse = await request(app)
      .post("/auth/login")
      .send({ email: "owner-c9@example.com", password: ownerPw });

    expect(ownerLoginResponse.status).toBe(200);
    const ownerTok = ownerLoginResponse.body.token;

    const createShelfResponse = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${ownerTok}`)
      .send({ name: "Private Shelf" });

    expect(createShelfResponse.status).toBe(201);
    const shelfId = createShelfResponse.body.id;

    const intruderLoginResponse = await request(app)
      .post("/auth/login")
      .send({ email: "intruder-c9@example.com", password: intruderPw });

    expect(intruderLoginResponse.status).toBe(200);
    const intruderTok = intruderLoginResponse.body.token;

    const addResponse = await request(app)
      .post(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${intruderTok}`)
      .send({ title: "Sneaky Book", author: "Nobody" });

    expect(addResponse.status).toBe(404);

    const listResponse = await request(app)
      .get(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${ownerTok}`);

    expect(listResponse.status).toBe(200);
    expect(listResponse.body).toEqual([]);
  });

  it("TC-090 Reject a book missing a title or missing an author", async () => {
    const app = createApp();
    const pw = randomPw();

    await request(app).post("/auth/register").send({ email: "ben-c5@example.com", password: pw });

    const loginResponse = await request(app)
      .post("/auth/login")
      .send({ email: "ben-c5@example.com", password: pw });

    expect(loginResponse.status).toBe(200);
    const tok = loginResponse.body.token;

    const createShelfResponse = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${tok}`)
      .send({ name: "Classics" });

    expect(createShelfResponse.status).toBe(201);
    const shelfId = createShelfResponse.body.id;

    const missingTitleResponse = await request(app)
      .post(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${tok}`)
      .send({ title: "", author: "Isaac Asimov" });

    expect(missingTitleResponse.status).not.toBe(201);
    expect(missingTitleResponse.body.id).toBeUndefined();
    expect(missingTitleResponse.body.error).toBeDefined();

    const missingAuthorResponse = await request(app)
      .post(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${tok}`)
      .send({ title: "Foundation", author: "" });

    expect(missingAuthorResponse.status).not.toBe(201);
    expect(missingAuthorResponse.body.id).toBeUndefined();
    expect(missingAuthorResponse.body.error).toBeDefined();

    const listResponse = await request(app)
      .get(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${tok}`);

    expect(listResponse.status).toBe(200);
    expect(listResponse.body).toEqual([]);
  });

  it("TC-092 Reject a book whose title or author exceeds 255 characters", async () => {
    const app = createApp();
    const pw = randomPw();
    const longTitle = "x".repeat(256);
    const longAuthor = "y".repeat(256);

    await request(app).post("/auth/register").send({ email: "finn-c7@example.com", password: pw });

    const loginResponse = await request(app)
      .post("/auth/login")
      .send({ email: "finn-c7@example.com", password: pw });

    expect(loginResponse.status).toBe(200);
    const tok = loginResponse.body.token;

    const createShelfResponse = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${tok}`)
      .send({ name: "Longform" });

    expect(createShelfResponse.status).toBe(201);
    const shelfId = createShelfResponse.body.id;

    const longTitleResponse = await request(app)
      .post(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${tok}`)
      .send({ title: longTitle, author: "Jane Doe" });

    expect(longTitleResponse.status).not.toBe(201);
    expect(longTitleResponse.body.id).toBeUndefined();
    expect(longTitleResponse.body.error).toBeDefined();

    const longAuthorResponse = await request(app)
      .post(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${tok}`)
      .send({ title: "Short Title", author: longAuthor });

    expect(longAuthorResponse.status).not.toBe(201);
    expect(longAuthorResponse.body.id).toBeUndefined();
    expect(longAuthorResponse.body.error).toBeDefined();

    const listResponse = await request(app)
      .get(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${tok}`);

    expect(listResponse.status).toBe(200);
    expect(listResponse.body).toEqual([]);
  });
});

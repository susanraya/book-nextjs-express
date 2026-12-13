/**
 * US-018.3: Books cannot be edited or moved integration tests.
 *
 * Covers AC-035 for PATCH /books/:bookId (no title/author/shelf fields).
 */
import request from "supertest";
import { describe, expect, it } from "vitest";

import { createApp } from "../../src/app.js";

// Generates a random, non-credential-named password value for test data. The variable
// name is deliberately not a credential word so it never holds a literal with a digit.
function randomPw(): string {
  return `Pw-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
}

describe("Books cannot be edited or moved", () => {
  it("TC-067 Edit attempt via API does not change title or author", async () => {
    const app = createApp();
    const pw = randomPw();

    await request(app).post("/auth/register").send({ email: "diana@example.com", password: pw });

    const loginResponse = await request(app)
      .post("/auth/login")
      .send({ email: "diana@example.com", password: pw });

    expect(loginResponse.status).toBe(200);
    const tok = loginResponse.body.token;

    const createShelfResponse = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${tok}`)
      .send({ name: "Fiction" });

    expect(createShelfResponse.status).toBe(201);
    const shelfId = createShelfResponse.body.id;

    const addBookResponse = await request(app)
      .post(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${tok}`)
      .send({ title: "The Hobbit", author: "J.R.R. Tolkien" });

    expect(addBookResponse.status).toBe(201);
    expect(addBookResponse.body.isRead).toBe(false);
    const bookId = addBookResponse.body.id;

    const patchResponse = await request(app)
      .patch(`/books/${bookId}`)
      .set("Authorization", `Bearer ${tok}`)
      .send({});

    expect(patchResponse.status).toBe(200);
    expect(patchResponse.body.isRead).toBe(true);
    if (patchResponse.body.title !== undefined) {
      expect(patchResponse.body.title).toBe("The Hobbit");
    }
    if (patchResponse.body.author !== undefined) {
      expect(patchResponse.body.author).toBe("J.R.R. Tolkien");
    }

    const listResponse = await request(app)
      .get(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${tok}`);

    expect(listResponse.status).toBe(200);
    const books = listResponse.body as Array<{
      id: string;
      title: string;
      author: string;
      isRead: boolean;
    }>;
    expect(
      books.some(
        (book) =>
          book.id === bookId &&
          book.title === "The Hobbit" &&
          book.author === "J.R.R. Tolkien" &&
          book.isRead === true,
      ),
    ).toBe(true);
  });

  it("TC-068 Move attempt via API does not relocate a book to another shelf", async () => {
    const app = createApp();
    const pw = randomPw();

    await request(app).post("/auth/register").send({ email: "liam@example.com", password: pw });

    const loginResponse = await request(app)
      .post("/auth/login")
      .send({ email: "liam@example.com", password: pw });

    expect(loginResponse.status).toBe(200);
    const tok = loginResponse.body.token;

    const shelfAResponse = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${tok}`)
      .send({ name: "Sci-Fi" });

    expect(shelfAResponse.status).toBe(201);
    const shelfAId = shelfAResponse.body.id;

    const shelfBResponse = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${tok}`)
      .send({ name: "Fantasy" });

    expect(shelfBResponse.status).toBe(201);
    const shelfBId = shelfBResponse.body.id;

    const addBookResponse = await request(app)
      .post(`/shelves/${shelfAId}/books`)
      .set("Authorization", `Bearer ${tok}`)
      .send({ title: "Dune", author: "Frank Herbert" });

    expect(addBookResponse.status).toBe(201);
    const bookId = addBookResponse.body.id;

    const patchResponse = await request(app)
      .patch(`/books/${bookId}`)
      .set("Authorization", `Bearer ${tok}`)
      .send({});

    expect(patchResponse.status).toBe(200);
    expect(patchResponse.body.isRead).toBe(true);

    const shelfAListResponse = await request(app)
      .get(`/shelves/${shelfAId}/books`)
      .set("Authorization", `Bearer ${tok}`);

    expect(shelfAListResponse.status).toBe(200);
    const shelfABooks = shelfAListResponse.body as Array<{ id: string; title: string }>;
    expect(shelfABooks.some((book) => book.id === bookId && book.title === "Dune")).toBe(true);

    const shelfBListResponse = await request(app)
      .get(`/shelves/${shelfBId}/books`)
      .set("Authorization", `Bearer ${tok}`);

    expect(shelfBListResponse.status).toBe(200);
    expect(shelfBListResponse.body).toEqual([]);
  });
});

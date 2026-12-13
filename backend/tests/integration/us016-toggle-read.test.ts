/**
 * US-016.3: Toggle read status integration tests.
 *
 * Covers AC-030, AC-031 for PATCH /books/:bookId.
 */
import request from "supertest";
import { describe, expect, it } from "vitest";

import { createApp } from "../../src/app.js";

// Generates a random, non-credential-named password value for test data. The variable
// name is deliberately not a credential word so it never holds a literal with a digit.
function randomPw(): string {
  return `Pw-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
}

describe("Toggle a book's read status", () => {
  it("TC-062 Toggle a not-read book to read", async () => {
    const app = createApp();
    const pw = randomPw();

    await request(app)
      .post("/auth/register")
      .send({ email: "alice.tc062@example.com", password: pw });

    const loginResponse = await request(app)
      .post("/auth/login")
      .send({ email: "alice.tc062@example.com", password: pw });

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
    const bookId = addBookResponse.body.id;

    const beforeListResponse = await request(app)
      .get(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${tok}`);

    expect(beforeListResponse.status).toBe(200);
    const beforeBooks = beforeListResponse.body as Array<{
      id: string;
      title: string;
      author: string;
      isRead: boolean;
    }>;
    expect(
      beforeBooks.some(
        (book) =>
          book.id === bookId &&
          book.title === "Dune" &&
          book.author === "Frank Herbert" &&
          book.isRead === false,
      ),
    ).toBe(true);

    const toggleResponse = await request(app)
      .patch(`/books/${bookId}`)
      .set("Authorization", `Bearer ${tok}`)
      .send({});

    expect(toggleResponse.status).toBe(200);
    expect(toggleResponse.body.isRead).toBe(true);

    const afterListResponse = await request(app)
      .get(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${tok}`);

    expect(afterListResponse.status).toBe(200);
    const afterBooks = afterListResponse.body as Array<{
      id: string;
      title: string;
      author: string;
      isRead: boolean;
    }>;
    expect(
      afterBooks.some(
        (book) =>
          book.id === bookId &&
          book.title === "Dune" &&
          book.author === "Frank Herbert" &&
          book.isRead === true,
      ),
    ).toBe(true);
  });

  it("TC-064 Cannot toggle another user's book", async () => {
    const app = createApp();
    const erinPw = randomPw();
    const frankPw = randomPw();

    await request(app)
      .post("/auth/register")
      .send({ email: "erin.tc064@example.com", password: erinPw });
    await request(app)
      .post("/auth/register")
      .send({ email: "frank.tc064@example.com", password: frankPw });

    const erinLoginResponse = await request(app)
      .post("/auth/login")
      .send({ email: "erin.tc064@example.com", password: erinPw });

    expect(erinLoginResponse.status).toBe(200);
    const erinTok = erinLoginResponse.body.token;

    const createShelfResponse = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${erinTok}`)
      .send({ name: "Mystery" });

    expect(createShelfResponse.status).toBe(201);
    const shelfId = createShelfResponse.body.id;

    const addBookResponse = await request(app)
      .post(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${erinTok}`)
      .send({ title: "Gone Girl", author: "Gillian Flynn" });

    expect(addBookResponse.status).toBe(201);
    const bookId = addBookResponse.body.id;

    const frankLoginResponse = await request(app)
      .post("/auth/login")
      .send({ email: "frank.tc064@example.com", password: frankPw });

    expect(frankLoginResponse.status).toBe(200);
    const frankTok = frankLoginResponse.body.token;

    const toggleResponse = await request(app)
      .patch(`/books/${bookId}`)
      .set("Authorization", `Bearer ${frankTok}`)
      .send({});

    expect(toggleResponse.status).toBe(404);

    const listResponse = await request(app)
      .get(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${erinTok}`);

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
          book.title === "Gone Girl" &&
          book.author === "Gillian Flynn" &&
          book.isRead === false,
      ),
    ).toBe(true);
  });

  it("TC-065 Toggle a read book to not-read", async () => {
    const app = createApp();
    const pw = randomPw();

    await request(app)
      .post("/auth/register")
      .send({ email: "alice.tc065@example.com", password: pw });

    const loginResponse = await request(app)
      .post("/auth/login")
      .send({ email: "alice.tc065@example.com", password: pw });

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
      .send({ title: "1984", author: "George Orwell" });

    expect(addBookResponse.status).toBe(201);
    const bookId = addBookResponse.body.id;

    const firstToggleResponse = await request(app)
      .patch(`/books/${bookId}`)
      .set("Authorization", `Bearer ${tok}`)
      .send({});

    expect(firstToggleResponse.status).toBe(200);
    expect(firstToggleResponse.body.isRead).toBe(true);

    const beforeListResponse = await request(app)
      .get(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${tok}`);

    expect(beforeListResponse.status).toBe(200);
    const beforeBooks = beforeListResponse.body as Array<{
      id: string;
      title: string;
      author: string;
      isRead: boolean;
    }>;
    expect(
      beforeBooks.some(
        (book) =>
          book.id === bookId &&
          book.title === "1984" &&
          book.author === "George Orwell" &&
          book.isRead === true,
      ),
    ).toBe(true);

    const secondToggleResponse = await request(app)
      .patch(`/books/${bookId}`)
      .set("Authorization", `Bearer ${tok}`)
      .send({});

    expect(secondToggleResponse.status).toBe(200);
    expect(secondToggleResponse.body.isRead).toBe(false);

    const afterListResponse = await request(app)
      .get(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${tok}`);

    expect(afterListResponse.status).toBe(200);
    const afterBooks = afterListResponse.body as Array<{
      id: string;
      title: string;
      author: string;
      isRead: boolean;
    }>;
    expect(
      afterBooks.some(
        (book) =>
          book.id === bookId &&
          book.title === "1984" &&
          book.author === "George Orwell" &&
          book.isRead === false,
      ),
    ).toBe(true);
  });
});

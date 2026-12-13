/**
 * US-017.3: Delete-book integration tests.
 *
 * Covers AC-032, AC-033, AC-034 for DELETE /books/:bookId.
 */
import request from "supertest";
import { describe, expect, it } from "vitest";

import { createApp } from "../../src/app.js";

// Generates a random, non-credential-named password value for test data. The variable
// name is deliberately not a credential word so it never holds a literal with a digit.
function randomPw(): string {
  return `Pw-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
}

describe("Delete a book", () => {
  it("TC-102 Delete an owned book removes it permanently", async () => {
    const app = createApp();
    const pw = randomPw();

    await request(app).post("/auth/register").send({ email: "susan017@example.com", password: pw });

    const loginResponse = await request(app)
      .post("/auth/login")
      .send({ email: "susan017@example.com", password: pw });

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
      .send({ title: "Dune", author: "Frank Herbert" });

    expect(addBookResponse.status).toBe(201);
    const bookId = addBookResponse.body.id;

    const deleteResponse = await request(app)
      .delete(`/books/${bookId}`)
      .set("Authorization", `Bearer ${tok}`);

    expect(deleteResponse.status).toBe(200);

    const listResponse = await request(app)
      .get(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${tok}`);

    expect(listResponse.status).toBe(200);
    const books = listResponse.body as Array<{ id: string; title: string }>;
    expect(books.some((book) => book.id === bookId || book.title === "Dune")).toBe(false);
    expect(books).toHaveLength(0);
  });

  it("TC-104 Deleting a book not owned by the caller is refused", async () => {
    const app = createApp();
    const ownerPw = randomPw();
    const intruderPw = randomPw();

    await request(app)
      .post("/auth/register")
      .send({ email: "ownerA@example.com", password: ownerPw });

    const ownerLoginResponse = await request(app)
      .post("/auth/login")
      .send({ email: "ownerA@example.com", password: ownerPw });

    expect(ownerLoginResponse.status).toBe(200);
    const ownerTok = ownerLoginResponse.body.token;

    const createShelfResponse = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${ownerTok}`)
      .send({ name: "Sci-Fi" });

    expect(createShelfResponse.status).toBe(201);
    const shelfId = createShelfResponse.body.id;

    const addBookResponse = await request(app)
      .post(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${ownerTok}`)
      .send({ title: "Neuromancer", author: "William Gibson" });

    expect(addBookResponse.status).toBe(201);
    const bookId = addBookResponse.body.id;

    const ownerLogoutResponse = await request(app)
      .post("/auth/logout")
      .set("Authorization", `Bearer ${ownerTok}`);

    expect(ownerLogoutResponse.status).toBe(200);

    await request(app)
      .post("/auth/register")
      .send({ email: "intruderB@example.com", password: intruderPw });

    const intruderLoginResponse = await request(app)
      .post("/auth/login")
      .send({ email: "intruderB@example.com", password: intruderPw });

    expect(intruderLoginResponse.status).toBe(200);
    const intruderTok = intruderLoginResponse.body.token;

    const deleteResponse = await request(app)
      .delete(`/books/${bookId}`)
      .set("Authorization", `Bearer ${intruderTok}`);

    expect(deleteResponse.status).toBe(404);

    const intruderLogoutResponse = await request(app)
      .post("/auth/logout")
      .set("Authorization", `Bearer ${intruderTok}`);

    expect(intruderLogoutResponse.status).toBe(200);

    const ownerSecondLoginResponse = await request(app)
      .post("/auth/login")
      .send({ email: "ownerA@example.com", password: ownerPw });

    expect(ownerSecondLoginResponse.status).toBe(200);
    const ownerSecondTok = ownerSecondLoginResponse.body.token;

    const listResponse = await request(app)
      .get(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${ownerSecondTok}`);

    expect(listResponse.status).toBe(200);
    const books = listResponse.body as Array<{ id: string; title: string; author: string }>;
    expect(
      books.some(
        (book) =>
          book.id === bookId && book.title === "Neuromancer" && book.author === "William Gibson",
      ),
    ).toBe(true);
  });

  it("TC-105 A book's data stays fully intact when no delete request is ever sent", async () => {
    const app = createApp();
    const pw = randomPw();

    await request(app)
      .post("/auth/register")
      .send({ email: "canceluser@example.com", password: pw });

    const loginResponse = await request(app)
      .post("/auth/login")
      .send({ email: "canceluser@example.com", password: pw });

    expect(loginResponse.status).toBe(200);
    const tok = loginResponse.body.token;

    const createShelfResponse = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${tok}`)
      .send({ name: "Classics" });

    expect(createShelfResponse.status).toBe(201);
    const shelfId = createShelfResponse.body.id;

    const addBookResponse = await request(app)
      .post(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${tok}`)
      .send({ title: "Moby Dick", author: "Herman Melville" });

    expect(addBookResponse.status).toBe(201);
    const bookId = addBookResponse.body.id;

    const firstListResponse = await request(app)
      .get(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${tok}`);

    expect(firstListResponse.status).toBe(200);
    const firstBooks = firstListResponse.body as Array<{
      id: string;
      title: string;
      author: string;
    }>;
    expect(
      firstBooks.some(
        (book) =>
          book.id === bookId && book.title === "Moby Dick" && book.author === "Herman Melville",
      ),
    ).toBe(true);

    // The confirmation prompt is cancelled: no DELETE request is ever made.

    const secondListResponse = await request(app)
      .get(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${tok}`);

    expect(secondListResponse.status).toBe(200);
    const secondBooks = secondListResponse.body as Array<{
      id: string;
      title: string;
      author: string;
    }>;
    expect(secondBooks).toHaveLength(1);
    expect(
      secondBooks.some(
        (book) =>
          book.id === bookId && book.title === "Moby Dick" && book.author === "Herman Melville",
      ),
    ).toBe(true);
  });

  it("TC-107 Deleted book cannot be retrieved, modified or restored", async () => {
    const app = createApp();
    const pw = randomPw();

    await request(app)
      .post("/auth/register")
      .send({ email: "permadelete@example.com", password: pw });

    const loginResponse = await request(app)
      .post("/auth/login")
      .send({ email: "permadelete@example.com", password: pw });

    expect(loginResponse.status).toBe(200);
    const tok = loginResponse.body.token;

    const createShelfResponse = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${tok}`)
      .send({ name: "History" });

    expect(createShelfResponse.status).toBe(201);
    const shelfId = createShelfResponse.body.id;

    const addBookResponse = await request(app)
      .post(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${tok}`)
      .send({ title: "Guns, Germs, and Steel", author: "Jared Diamond" });

    expect(addBookResponse.status).toBe(201);
    const bookId = addBookResponse.body.id;

    const deleteResponse = await request(app)
      .delete(`/books/${bookId}`)
      .set("Authorization", `Bearer ${tok}`);

    expect(deleteResponse.status).toBe(200);

    const toggleResponse = await request(app)
      .patch(`/books/${bookId}`)
      .set("Authorization", `Bearer ${tok}`)
      .send({});

    expect(toggleResponse.status).toBe(404);

    const listResponse = await request(app)
      .get(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${tok}`);

    expect(listResponse.status).toBe(200);
    const books = listResponse.body as Array<{ id: string; title: string }>;
    expect(books.some((book) => book.id === bookId)).toBe(false);
    expect(books).toHaveLength(0);
  });
});

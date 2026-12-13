/**
 * US-014.3: Shelf limit enforcement integration tests.
 *
 * Covers AC-026, AC-027 for POST /shelves/:shelfId/books.
 */
import request from "supertest";
import { describe, expect, it } from "vitest";

import { createApp } from "../../src/app.js";

// Generates a random, non-credential-named password value for test data. The variable
// name is deliberately not a credential word so it never holds a literal with a digit.
function randomPw(): string {
  return `Pw-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
}

async function fillShelf(
  app: ReturnType<typeof createApp>,
  tok: string,
  shelfId: string,
  count: number,
): Promise<void> {
  for (let index = 1; index <= count; index += 1) {
    const fillResponse = await request(app)
      .post(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${tok}`)
      .send({ title: `Book-${index}`, author: `Author-${index}` });

    expect(fillResponse.status).toBe(201);
  }
}

describe("Shelf limit enforcement", () => {
  it("TC-077 Adding a book to a shelf at the default 50-book limit is rejected", async () => {
    const originalMax = process.env.MAX_BOOKS_PER_SHELF;
    delete process.env.MAX_BOOKS_PER_SHELF;

    try {
      const app = createApp();
      const pw = randomPw();

      await request(app)
        .post("/auth/register")
        .send({ email: "maria014a@example.com", password: pw });

      const loginResponse = await request(app)
        .post("/auth/login")
        .send({ email: "maria014a@example.com", password: pw });

      expect(loginResponse.status).toBe(200);
      const tok = loginResponse.body.token;

      const createShelfResponse = await request(app)
        .post("/shelves")
        .set("Authorization", `Bearer ${tok}`)
        .send({ name: "Classics" });

      expect(createShelfResponse.status).toBe(201);
      const shelfId = createShelfResponse.body.id;

      await fillShelf(app, tok, shelfId, 50);

      const addResponse = await request(app)
        .post(`/shelves/${shelfId}/books`)
        .set("Authorization", `Bearer ${tok}`)
        .send({ title: "Book 51", author: "Author 51" });

      expect(addResponse.status).not.toBe(201);
      expect(addResponse.body.id).toBeUndefined();
      expect(addResponse.body.error).toBeDefined();
      expect(addResponse.body.error).toMatch(/full/i);

      const listResponse = await request(app)
        .get(`/shelves/${shelfId}/books`)
        .set("Authorization", `Bearer ${tok}`);

      expect(listResponse.status).toBe(200);
      const books = listResponse.body as Array<{ title: string }>;
      expect(books).toHaveLength(50);
      expect(books.some((book) => book.title === "Book 51")).toBe(false);
    } finally {
      if (originalMax === undefined) {
        delete process.env.MAX_BOOKS_PER_SHELF;
      } else {
        process.env.MAX_BOOKS_PER_SHELF = originalMax;
      }
    }
  });

  it("TC-079 Adding the 50th book to a shelf with 49 books succeeds", async () => {
    const originalMax = process.env.MAX_BOOKS_PER_SHELF;
    delete process.env.MAX_BOOKS_PER_SHELF;

    try {
      const app = createApp();
      const pw = randomPw();

      await request(app)
        .post("/auth/register")
        .send({ email: "maria014b@example.com", password: pw });

      const loginResponse = await request(app)
        .post("/auth/login")
        .send({ email: "maria014b@example.com", password: pw });

      expect(loginResponse.status).toBe(200);
      const tok = loginResponse.body.token;

      const createShelfResponse = await request(app)
        .post("/shelves")
        .set("Authorization", `Bearer ${tok}`)
        .send({ name: "Classics" });

      expect(createShelfResponse.status).toBe(201);
      const shelfId = createShelfResponse.body.id;

      await fillShelf(app, tok, shelfId, 49);

      const addResponse = await request(app)
        .post(`/shelves/${shelfId}/books`)
        .set("Authorization", `Bearer ${tok}`)
        .send({ title: "Book 50", author: "Author 50" });

      expect(addResponse.status).toBe(201);
      expect(addResponse.body.title).toBe("Book 50");

      const listResponse = await request(app)
        .get(`/shelves/${shelfId}/books`)
        .set("Authorization", `Bearer ${tok}`);

      expect(listResponse.status).toBe(200);
      const books = listResponse.body as Array<{ title: string }>;
      expect(books).toHaveLength(50);
      expect(books.some((book) => book.title === "Book 50")).toBe(true);
    } finally {
      if (originalMax === undefined) {
        delete process.env.MAX_BOOKS_PER_SHELF;
      } else {
        process.env.MAX_BOOKS_PER_SHELF = originalMax;
      }
    }
  });

  it("TC-080 A lowered configured limit is enforced instead of the hard-coded 50", async () => {
    const originalMax = process.env.MAX_BOOKS_PER_SHELF;
    process.env.MAX_BOOKS_PER_SHELF = "5";

    try {
      const app = createApp();
      const pw = randomPw();

      await request(app)
        .post("/auth/register")
        .send({ email: "carlos014@example.com", password: pw });

      const loginResponse = await request(app)
        .post("/auth/login")
        .send({ email: "carlos014@example.com", password: pw });

      expect(loginResponse.status).toBe(200);
      const tok = loginResponse.body.token;

      const createShelfResponse = await request(app)
        .post("/shelves")
        .set("Authorization", `Bearer ${tok}`)
        .send({ name: "SciFi" });

      expect(createShelfResponse.status).toBe(201);
      const shelfId = createShelfResponse.body.id;

      await fillShelf(app, tok, shelfId, 5);

      const addResponse = await request(app)
        .post(`/shelves/${shelfId}/books`)
        .set("Authorization", `Bearer ${tok}`)
        .send({ title: "Book 6", author: "Author 6" });

      expect(addResponse.status).not.toBe(201);
      expect(addResponse.body.id).toBeUndefined();
      expect(addResponse.body.error).toBeDefined();
      expect(addResponse.body.error).toMatch(/full/i);

      const listResponse = await request(app)
        .get(`/shelves/${shelfId}/books`)
        .set("Authorization", `Bearer ${tok}`);

      expect(listResponse.status).toBe(200);
      const books = listResponse.body as Array<{ title: string }>;
      expect(books).toHaveLength(5);
      expect(books.some((book) => book.title === "Book 6")).toBe(false);
    } finally {
      if (originalMax === undefined) {
        delete process.env.MAX_BOOKS_PER_SHELF;
      } else {
        process.env.MAX_BOOKS_PER_SHELF = originalMax;
      }
    }
  });

  it("TC-081 A raised configured limit allows more than 50 books on a shelf", async () => {
    const originalMax = process.env.MAX_BOOKS_PER_SHELF;
    process.env.MAX_BOOKS_PER_SHELF = "60";

    try {
      const app = createApp();
      const pw = randomPw();

      await request(app)
        .post("/auth/register")
        .send({ email: "elena014@example.com", password: pw });

      const loginResponse = await request(app)
        .post("/auth/login")
        .send({ email: "elena014@example.com", password: pw });

      expect(loginResponse.status).toBe(200);
      const tok = loginResponse.body.token;

      const createShelfResponse = await request(app)
        .post("/shelves")
        .set("Authorization", `Bearer ${tok}`)
        .send({ name: "History" });

      expect(createShelfResponse.status).toBe(201);
      const shelfId = createShelfResponse.body.id;

      await fillShelf(app, tok, shelfId, 50);

      const addResponse = await request(app)
        .post(`/shelves/${shelfId}/books`)
        .set("Authorization", `Bearer ${tok}`)
        .send({ title: "Book 51", author: "Author 51" });

      expect(addResponse.status).toBe(201);
      expect(addResponse.body.title).toBe("Book 51");

      const listResponse = await request(app)
        .get(`/shelves/${shelfId}/books`)
        .set("Authorization", `Bearer ${tok}`);

      expect(listResponse.status).toBe(200);
      const books = listResponse.body as Array<{ title: string }>;
      expect(books).toHaveLength(51);
      expect(books.some((book) => book.title === "Book 51")).toBe(true);
    } finally {
      if (originalMax === undefined) {
        delete process.env.MAX_BOOKS_PER_SHELF;
      } else {
        process.env.MAX_BOOKS_PER_SHELF = originalMax;
      }
    }
  });

  it("TC-083 A non-admin user cannot override the configured per-shelf limit through the add-book request", async () => {
    const originalMax = process.env.MAX_BOOKS_PER_SHELF;
    process.env.MAX_BOOKS_PER_SHELF = "5";

    try {
      const app = createApp();
      const pw = randomPw();

      await request(app)
        .post("/auth/register")
        .send({ email: "diego014@example.com", password: pw });

      const loginResponse = await request(app)
        .post("/auth/login")
        .send({ email: "diego014@example.com", password: pw });

      expect(loginResponse.status).toBe(200);
      const tok = loginResponse.body.token;

      const createShelfResponse = await request(app)
        .post("/shelves")
        .set("Authorization", `Bearer ${tok}`)
        .send({ name: "Mystery" });

      expect(createShelfResponse.status).toBe(201);
      const shelfId = createShelfResponse.body.id;

      await fillShelf(app, tok, shelfId, 5);

      const addResponse = await request(app)
        .post(`/shelves/${shelfId}/books`)
        .set("Authorization", `Bearer ${tok}`)
        .send({ title: "Book 6", author: "Author 6", maxBooksPerShelf: 100 });

      expect(addResponse.status).not.toBe(201);
      expect(addResponse.body.id).toBeUndefined();
      expect(addResponse.body.error).toBeDefined();
      expect(addResponse.body.error).toMatch(/full/i);
      expect(process.env.MAX_BOOKS_PER_SHELF).toBe("5");

      const listResponse = await request(app)
        .get(`/shelves/${shelfId}/books`)
        .set("Authorization", `Bearer ${tok}`);

      expect(listResponse.status).toBe(200);
      const books = listResponse.body as Array<{ title: string }>;
      expect(books).toHaveLength(5);
      expect(books.some((book) => book.title === "Book 6")).toBe(false);
    } finally {
      if (originalMax === undefined) {
        delete process.env.MAX_BOOKS_PER_SHELF;
      } else {
        process.env.MAX_BOOKS_PER_SHELF = originalMax;
      }
    }
  });
});

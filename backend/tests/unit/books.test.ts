/**
 * US-007.1: Scope shelves and books to the signed-in owner.
 *
 * Covers AC-012: a shelf belonging to another user never discloses its books, and the
 * owner-lookup the handler relies on correctly tells owned shelves from everyone else's.
 */
import request from "supertest";
import { describe, expect, it } from "vitest";

import { createApp } from "../../src/app.js";
import { bookOwnerId, maxBooksPerShelf, shelfOwnerId } from "../../src/services/books.js";

function randomPw(): string {
  return `Pw-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
}

async function signedInUser(
  app: ReturnType<typeof createApp>,
  email: string,
): Promise<{ token: string; id: string }> {
  const pw = randomPw();
  const response = await request(app).post("/auth/register").send({ email, password: pw });
  return { token: response.body.token as string, id: response.body.user.id as string };
}

describe("shelfOwnerId", () => {
  it("ac012 returns the owning user's id for a shelf that exists", async () => {
    const app = createApp();
    const alice = await signedInUser(app, "alice-books@example.com");

    const created = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${alice.token}`)
      .send({ name: "Fiction" });

    const ownerId = await shelfOwnerId(created.body.id as string);
    expect(ownerId).toBe(alice.id);
  }, 15000);

  it("ac012 returns null for a shelf that does not exist", async () => {
    const ownerId = await shelfOwnerId("00000000-0000-0000-0000-000000000000");
    expect(ownerId).toBeNull();
  }, 15000);
});

describe("GET /shelves/:shelfId/books", () => {
  it("ac012 returns not found for a shelf not owned by the caller", async () => {
    const app = createApp();
    const alice = await signedInUser(app, "alice-books2@example.com");
    const bob = await signedInUser(app, "bob-books2@example.com");

    const bobShelf = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${bob.token}`)
      .send({ name: "Mystery" });

    const response = await request(app)
      .get(`/shelves/${bobShelf.body.id as string}/books`)
      .set("Authorization", `Bearer ${alice.token}`);

    expect(response.status).toBe(404);
  }, 15000);

  it("ac012 returns an empty list for the owner's own empty shelf", async () => {
    const app = createApp();
    const alice = await signedInUser(app, "alice-books3@example.com");

    const shelf = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${alice.token}`)
      .send({ name: "To Read" });

    const response = await request(app)
      .get(`/shelves/${shelf.body.id as string}/books`)
      .set("Authorization", `Bearer ${alice.token}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual([]);
  }, 15000);

  it("ac012 rejects a request with no session", async () => {
    const app = createApp();
    const alice = await signedInUser(app, "alice-books4@example.com");

    const shelf = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${alice.token}`)
      .send({ name: "To Read" });

    const response = await request(app).get(`/shelves/${shelf.body.id as string}/books`);

    expect(response.status).toBe(401);
  }, 15000);

  it("ac013 returns not found for adding a book to a shelf not owned by the caller", async () => {
    const app = createApp();
    const alice = await signedInUser(app, "alice-books5@example.com");
    const bob = await signedInUser(app, "bob-books5@example.com");

    const bobShelf = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${bob.token}`)
      .send({ name: "Mystery" });

    const response = await request(app)
      .post(`/shelves/${bobShelf.body.id as string}/books`)
      .set("Authorization", `Bearer ${alice.token}`)
      .send({ title: "Foundation", author: "Isaac Asimov" });

    expect(response.status).toBe(404);

    const list = await request(app)
      .get(`/shelves/${bobShelf.body.id as string}/books`)
      .set("Authorization", `Bearer ${bob.token}`);
    expect(list.body).toEqual([]);
  }, 15000);
});

describe("POST /shelves/:shelfId/books", () => {
  it("ac023 adds a not-read book with a valid title and author to the shelf's list", async () => {
    const app = createApp();
    const alice = await signedInUser(app, "alice-books-add1@example.com");

    const shelf = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${alice.token}`)
      .send({ name: "Fantasy" });

    const created = await request(app)
      .post(`/shelves/${shelf.body.id as string}/books`)
      .set("Authorization", `Bearer ${alice.token}`)
      .send({ title: "Dune", author: "Frank Herbert" });

    expect(created.status).toBe(201);
    expect(created.body.title).toBe("Dune");
    expect(created.body.author).toBe("Frank Herbert");
    expect(created.body.isRead).toBe(false);

    const list = await request(app)
      .get(`/shelves/${shelf.body.id as string}/books`)
      .set("Authorization", `Bearer ${alice.token}`);

    expect(list.body).toHaveLength(1);
    expect(list.body[0].title).toBe("Dune");
    expect(list.body[0].author).toBe("Frank Herbert");
    expect(list.body[0].isRead).toBe(false);
  }, 15000);

  it("ac023 rejects adding a book once the shelf has reached its capacity", async () => {
    const app = createApp();
    const alice = await signedInUser(app, "alice-books-full@example.com");

    const shelf = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${alice.token}`)
      .send({ name: "Full Shelf" });

    const limit = maxBooksPerShelf();
    for (let i = 0; i < limit; i += 1) {
      const response = await request(app)
        .post(`/shelves/${shelf.body.id as string}/books`)
        .set("Authorization", `Bearer ${alice.token}`)
        .send({ title: `Book ${i}`, author: "Some Author" });
      expect(response.status).toBe(201);
    }

    const rejected = await request(app)
      .post(`/shelves/${shelf.body.id as string}/books`)
      .set("Authorization", `Bearer ${alice.token}`)
      .send({ title: "One More", author: "Some Author" });

    expect(rejected.status).toBe(409);

    const list = await request(app)
      .get(`/shelves/${shelf.body.id as string}/books`)
      .set("Authorization", `Bearer ${alice.token}`);
    expect(list.body).toHaveLength(limit);
    expect(list.body.some((book: { title: string }) => book.title === "One More")).toBe(false);
  }, 30000);

  it("ac024 rejects a book with an empty title and adds nothing", async () => {
    const app = createApp();
    const alice = await signedInUser(app, "alice-books-notitle@example.com");

    const shelf = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${alice.token}`)
      .send({ name: "Classics" });

    const response = await request(app)
      .post(`/shelves/${shelf.body.id as string}/books`)
      .set("Authorization", `Bearer ${alice.token}`)
      .send({ title: "", author: "Isaac Asimov" });

    expect(response.status).toBe(400);

    const list = await request(app)
      .get(`/shelves/${shelf.body.id as string}/books`)
      .set("Authorization", `Bearer ${alice.token}`);
    expect(list.body).toEqual([]);
  }, 15000);

  it("ac024 rejects a book with an empty author and adds nothing", async () => {
    const app = createApp();
    const alice = await signedInUser(app, "alice-books-noauthor@example.com");

    const shelf = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${alice.token}`)
      .send({ name: "Classics 2" });

    const response = await request(app)
      .post(`/shelves/${shelf.body.id as string}/books`)
      .set("Authorization", `Bearer ${alice.token}`)
      .send({ title: "Foundation", author: "" });

    expect(response.status).toBe(400);

    const list = await request(app)
      .get(`/shelves/${shelf.body.id as string}/books`)
      .set("Authorization", `Bearer ${alice.token}`);
    expect(list.body).toEqual([]);
  }, 15000);

  it("ac025 rejects a book whose title exceeds 255 characters and adds nothing", async () => {
    const app = createApp();
    const alice = await signedInUser(app, "alice-books-longtitle@example.com");

    const shelf = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${alice.token}`)
      .send({ name: "Longform" });

    const response = await request(app)
      .post(`/shelves/${shelf.body.id as string}/books`)
      .set("Authorization", `Bearer ${alice.token}`)
      .send({ title: "x".repeat(256), author: "Jane Doe" });

    expect(response.status).toBe(400);

    const list = await request(app)
      .get(`/shelves/${shelf.body.id as string}/books`)
      .set("Authorization", `Bearer ${alice.token}`);
    expect(list.body).toEqual([]);
  }, 15000);

  it("ac025 rejects a book whose author exceeds 255 characters and adds nothing", async () => {
    const app = createApp();
    const alice = await signedInUser(app, "alice-books-longauthor@example.com");

    const shelf = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${alice.token}`)
      .send({ name: "Longform 2" });

    const response = await request(app)
      .post(`/shelves/${shelf.body.id as string}/books`)
      .set("Authorization", `Bearer ${alice.token}`)
      .send({ title: "Short Title", author: "y".repeat(256) });

    expect(response.status).toBe(400);

    const list = await request(app)
      .get(`/shelves/${shelf.body.id as string}/books`)
      .set("Authorization", `Bearer ${alice.token}`);
    expect(list.body).toEqual([]);
  }, 15000);
});

describe("bookOwnerId", () => {
  it("ac014 returns the owning user's id for a book that exists", async () => {
    const app = createApp();
    const alice = await signedInUser(app, "alice-books6@example.com");

    const shelf = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${alice.token}`)
      .send({ name: "Fiction" });
    const book = await request(app)
      .post(`/shelves/${shelf.body.id as string}/books`)
      .set("Authorization", `Bearer ${alice.token}`)
      .send({ title: "Dune", author: "Frank Herbert" });

    const ownerId = await bookOwnerId(book.body.id as string);
    expect(ownerId).toBe(alice.id);
  }, 15000);

  it("ac014 returns null for a book that does not exist", async () => {
    const ownerId = await bookOwnerId("00000000-0000-0000-0000-000000000000");
    expect(ownerId).toBeNull();
  }, 15000);
});

describe("PATCH /books/:bookId", () => {
  it("ac014 returns not found and leaves the read status unchanged for a book not owned by the caller", async () => {
    const app = createApp();
    const alice = await signedInUser(app, "alice-books7@example.com");
    const bob = await signedInUser(app, "bob-books7@example.com");

    const shelf = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${alice.token}`)
      .send({ name: "Fiction" });
    const book = await request(app)
      .post(`/shelves/${shelf.body.id as string}/books`)
      .set("Authorization", `Bearer ${alice.token}`)
      .send({ title: "Dune", author: "Frank Herbert" });

    const response = await request(app)
      .patch(`/books/${book.body.id as string}`)
      .set("Authorization", `Bearer ${bob.token}`);

    expect(response.status).toBe(404);

    const list = await request(app)
      .get(`/shelves/${shelf.body.id as string}/books`)
      .set("Authorization", `Bearer ${alice.token}`);
    expect(list.body[0].isRead).toBe(false);
  }, 15000);

  it("ac014 toggles the read status for the owner's own book", async () => {
    const app = createApp();
    const alice = await signedInUser(app, "alice-books8@example.com");

    const shelf = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${alice.token}`)
      .send({ name: "Fiction" });
    const book = await request(app)
      .post(`/shelves/${shelf.body.id as string}/books`)
      .set("Authorization", `Bearer ${alice.token}`)
      .send({ title: "Dune", author: "Frank Herbert" });

    const response = await request(app)
      .patch(`/books/${book.body.id as string}`)
      .set("Authorization", `Bearer ${alice.token}`);

    expect(response.status).toBe(200);
    expect(response.body.isRead).toBe(true);
  }, 15000);

  it("ac014 rejects a request with no session", async () => {
    const app = createApp();
    const alice = await signedInUser(app, "alice-books9@example.com");

    const shelf = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${alice.token}`)
      .send({ name: "Fiction" });
    const book = await request(app)
      .post(`/shelves/${shelf.body.id as string}/books`)
      .set("Authorization", `Bearer ${alice.token}`)
      .send({ title: "Dune", author: "Frank Herbert" });

    const response = await request(app).patch(`/books/${book.body.id as string}`);

    expect(response.status).toBe(401);
  }, 15000);

  it("ac030 toggles a not-read book to read and shows the new status", async () => {
    const app = createApp();
    const alice = await signedInUser(app, "alice-books-toggle1@example.com");

    const shelf = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${alice.token}`)
      .send({ name: "Fantasy" });
    const book = await request(app)
      .post(`/shelves/${shelf.body.id as string}/books`)
      .set("Authorization", `Bearer ${alice.token}`)
      .send({ title: "Dune", author: "Frank Herbert" });
    expect(book.body.isRead).toBe(false);

    const response = await request(app)
      .patch(`/books/${book.body.id as string}`)
      .set("Authorization", `Bearer ${alice.token}`);

    expect(response.status).toBe(200);
    expect(response.body.isRead).toBe(true);

    const list = await request(app)
      .get(`/shelves/${shelf.body.id as string}/books`)
      .set("Authorization", `Bearer ${alice.token}`);
    expect(list.body[0].isRead).toBe(true);
  }, 15000);

  it("ac031 toggles a read book back to not-read and shows the new status", async () => {
    const app = createApp();
    const alice = await signedInUser(app, "alice-books-toggle2@example.com");

    const shelf = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${alice.token}`)
      .send({ name: "Fantasy" });
    const book = await request(app)
      .post(`/shelves/${shelf.body.id as string}/books`)
      .set("Authorization", `Bearer ${alice.token}`)
      .send({ title: "1984", author: "George Orwell" });

    const firstToggle = await request(app)
      .patch(`/books/${book.body.id as string}`)
      .set("Authorization", `Bearer ${alice.token}`);
    expect(firstToggle.body.isRead).toBe(true);

    const secondToggle = await request(app)
      .patch(`/books/${book.body.id as string}`)
      .set("Authorization", `Bearer ${alice.token}`);

    expect(secondToggle.status).toBe(200);
    expect(secondToggle.body.isRead).toBe(false);

    const list = await request(app)
      .get(`/shelves/${shelf.body.id as string}/books`)
      .set("Authorization", `Bearer ${alice.token}`);
    expect(list.body[0].isRead).toBe(false);
  }, 15000);

  it("ac030 returns not found for toggling a book not owned by the caller and leaves it unchanged", async () => {
    const app = createApp();
    const erin = await signedInUser(app, "erin-books-toggle@example.com");
    const frank = await signedInUser(app, "frank-books-toggle@example.com");

    const shelf = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${erin.token}`)
      .send({ name: "Mystery" });
    const book = await request(app)
      .post(`/shelves/${shelf.body.id as string}/books`)
      .set("Authorization", `Bearer ${erin.token}`)
      .send({ title: "Gone Girl", author: "Gillian Flynn" });

    const response = await request(app)
      .patch(`/books/${book.body.id as string}`)
      .set("Authorization", `Bearer ${frank.token}`);

    expect(response.status).toBe(404);

    const list = await request(app)
      .get(`/shelves/${shelf.body.id as string}/books`)
      .set("Authorization", `Bearer ${erin.token}`);
    expect(list.body[0].isRead).toBe(false);
  }, 15000);
});

describe("DELETE /books/:bookId", () => {
  it("ac014 returns not found and does not delete a book not owned by the caller", async () => {
    const app = createApp();
    const alice = await signedInUser(app, "alice-books10@example.com");
    const bob = await signedInUser(app, "bob-books10@example.com");

    const shelf = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${alice.token}`)
      .send({ name: "Fiction" });
    const book = await request(app)
      .post(`/shelves/${shelf.body.id as string}/books`)
      .set("Authorization", `Bearer ${alice.token}`)
      .send({ title: "Dune", author: "Frank Herbert" });

    const response = await request(app)
      .delete(`/books/${book.body.id as string}`)
      .set("Authorization", `Bearer ${bob.token}`);

    expect(response.status).toBe(404);

    const list = await request(app)
      .get(`/shelves/${shelf.body.id as string}/books`)
      .set("Authorization", `Bearer ${alice.token}`);
    expect(list.body).toHaveLength(1);
  }, 15000);

  it("ac014 deletes the owner's own book permanently", async () => {
    const app = createApp();
    const alice = await signedInUser(app, "alice-books11@example.com");

    const shelf = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${alice.token}`)
      .send({ name: "Fiction" });
    const book = await request(app)
      .post(`/shelves/${shelf.body.id as string}/books`)
      .set("Authorization", `Bearer ${alice.token}`)
      .send({ title: "Dune", author: "Frank Herbert" });

    const response = await request(app)
      .delete(`/books/${book.body.id as string}`)
      .set("Authorization", `Bearer ${alice.token}`);

    expect(response.status).toBe(200);

    const list = await request(app)
      .get(`/shelves/${shelf.body.id as string}/books`)
      .set("Authorization", `Bearer ${alice.token}`);
    expect(list.body).toEqual([]);
  }, 15000);
});

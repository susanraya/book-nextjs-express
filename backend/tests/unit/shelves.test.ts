/**
 * US-009.1: Shelf creation and listing API.
 *
 * Covers AC-015 (a valid, unique name creates a shelf that appears in the user's list)
 * and AC-016 (an empty or over-length name is rejected and no shelf is created).
 */
import request from "supertest";
import { afterEach, describe, expect, it } from "vitest";

import { createApp } from "../../src/app.js";

function randomPw(): string {
  return `Pw-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
}

async function signedInToken(app: ReturnType<typeof createApp>, email: string): Promise<string> {
  const pw = randomPw();
  const response = await request(app).post("/auth/register").send({ email, password: pw });
  return response.body.token as string;
}

async function fillShelf(
  app: ReturnType<typeof createApp>,
  token: string,
  shelfId: string,
  count: number,
): Promise<void> {
  for (let i = 1; i <= count; i += 1) {
    const response = await request(app)
      .post(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${token}`)
      .send({ title: `Book-${i}`, author: `Author-${i}` });
    expect(response.status).toBe(201);
  }
}

describe("GET /shelves", () => {
  it("ac015 rejects a request with no session", async () => {
    const app = createApp();

    const response = await request(app).get("/shelves");

    expect(response.status).toBe(401);
  }, 15000);

  it("ac012 only shelves I created are listed and no other user's shelves appear", async () => {
    const app = createApp();
    const tokA = await signedInToken(app, "petra@example.com");
    const tokB = await signedInToken(app, "quinn@example.com");

    await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${tokA}`)
      .send({ name: "Fiction" });
    await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${tokB}`)
      .send({ name: "Mystery" });

    const listA = await request(app).get("/shelves").set("Authorization", `Bearer ${tokA}`);

    expect(listA.status).toBe(200);
    expect(listA.body).toHaveLength(1);
    expect(listA.body[0].name).toBe("Fiction");
    expect(listA.body.some((s: { name: string }) => s.name === "Mystery")).toBe(false);
  }, 15000);

  it("ac015 only lists the signed-in user's own shelves", async () => {
    const app = createApp();
    const tokA = await signedInToken(app, "alice@example.com");
    const tokB = await signedInToken(app, "bob@example.com");

    await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${tokA}`)
      .send({ name: "Alice's Shelf" });

    const responseB = await request(app).get("/shelves").set("Authorization", `Bearer ${tokB}`);

    expect(responseB.status).toBe(200);
    expect(responseB.body).toEqual([]);
  }, 25000);
});

describe("POST /shelves", () => {
  it("ac015 creates a shelf with a valid unique name and it appears in the list", async () => {
    const app = createApp();
    const tok = await signedInToken(app, "maria@example.com");

    const createResponse = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${tok}`)
      .send({ name: "Classic Novels" });

    expect(createResponse.status).toBe(201);
    expect(createResponse.body.name).toBe("Classic Novels");
    expect(typeof createResponse.body.id).toBe("string");

    const listResponse = await request(app).get("/shelves").set("Authorization", `Bearer ${tok}`);
    expect(listResponse.status).toBe(200);
    expect(listResponse.body).toHaveLength(1);
    expect(listResponse.body[0].name).toBe("Classic Novels");
  }, 15000);

  it("ac015 rejects a name the user already uses and creates no shelf", async () => {
    const app = createApp();
    const tok = await signedInToken(app, "mystery@example.com");

    await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${tok}`)
      .send({ name: "Mystery Classics" });

    const duplicate = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${tok}`)
      .send({ name: "Mystery Classics" });

    expect(duplicate.status).toBe(409);

    const listResponse = await request(app).get("/shelves").set("Authorization", `Bearer ${tok}`);
    expect(listResponse.body).toHaveLength(1);
  }, 15000);

  it("ac015 allows two different users to each have a shelf with the same name", async () => {
    const app = createApp();
    const tokA = await signedInToken(app, "carla@example.com");
    const tokB = await signedInToken(app, "dave@example.com");

    const responseA = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${tokA}`)
      .send({ name: "To Read" });
    const responseB = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${tokB}`)
      .send({ name: "To Read" });

    expect(responseA.status).toBe(201);
    expect(responseB.status).toBe(201);
  }, 15000);

  it("ac016 rejects an empty name and creates no shelf", async () => {
    const app = createApp();
    const tok = await signedInToken(app, "empty@example.com");

    const response = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${tok}`)
      .send({ name: "" });

    expect(response.status).toBe(400);

    const listResponse = await request(app).get("/shelves").set("Authorization", `Bearer ${tok}`);
    expect(listResponse.body).toEqual([]);
  }, 15000);

  it("ac016 rejects a name longer than 100 characters and creates no shelf", async () => {
    const app = createApp();
    const tok = await signedInToken(app, "toolong@example.com");

    const response = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${tok}`)
      .send({ name: "A".repeat(101) });

    expect(response.status).toBe(400);

    const listResponse = await request(app).get("/shelves").set("Authorization", `Bearer ${tok}`);
    expect(listResponse.body).toEqual([]);
  }, 15000);

  it("ac016 accepts a name of exactly 100 characters", async () => {
    const app = createApp();
    const tok = await signedInToken(app, "exact@example.com");

    const response = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${tok}`)
      .send({ name: "B".repeat(100) });

    expect(response.status).toBe(201);
  }, 15000);

  it("ac015 rejects a request with no session and creates no shelf", async () => {
    const app = createApp();

    const response = await request(app).post("/shelves").send({ name: "Orphan Shelf" });

    expect(response.status).toBe(401);
  }, 15000);

  it("ac017 rejects a second shelf with a name this user already has", async () => {
    const app = createApp();
    const tok = await signedInToken(app, "maria-ac017@example.com");

    const first = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${tok}`)
      .send({ name: "Fiction" });
    expect(first.status).toBe(201);

    const second = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${tok}`)
      .send({ name: "Fiction" });

    expect(second.status).toBe(409);
    expect(second.body.error).toBe("you already have a shelf with this name");

    const listResponse = await request(app).get("/shelves").set("Authorization", `Bearer ${tok}`);
    expect(listResponse.body).toHaveLength(1);
  }, 15000);

  it("ac013 returns not found and does not delete a shelf not owned by the caller", async () => {
    const app = createApp();
    const tokA = await signedInToken(app, "alice-shelf-del@example.com");
    const tokB = await signedInToken(app, "bob-shelf-del@example.com");

    const shelf = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${tokA}`)
      .send({ name: "Sci-Fi" });

    const response = await request(app)
      .delete(`/shelves/${shelf.body.id as string}`)
      .set("Authorization", `Bearer ${tokB}`);

    expect(response.status).toBe(404);

    const listA = await request(app).get("/shelves").set("Authorization", `Bearer ${tokA}`);
    expect(listA.body).toHaveLength(1);
  }, 15000);

  it("ac013 deletes the owner's own shelf, cascading to its books", async () => {
    const app = createApp();
    const tok = await signedInToken(app, "shelf-del-owner@example.com");

    const shelf = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${tok}`)
      .send({ name: "Sci-Fi" });
    await request(app)
      .post(`/shelves/${shelf.body.id as string}/books`)
      .set("Authorization", `Bearer ${tok}`)
      .send({ title: "Dune", author: "Frank Herbert" });

    const response = await request(app)
      .delete(`/shelves/${shelf.body.id as string}`)
      .set("Authorization", `Bearer ${tok}`);

    expect(response.status).toBe(200);

    const list = await request(app).get("/shelves").set("Authorization", `Bearer ${tok}`);
    expect(list.body).toEqual([]);
  }, 15000);

  it("ac013 rejects a delete request with no session", async () => {
    const app = createApp();
    const tok = await signedInToken(app, "shelf-del-nosession@example.com");

    const shelf = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${tok}`)
      .send({ name: "Sci-Fi" });

    const response = await request(app).delete(`/shelves/${shelf.body.id as string}`);

    expect(response.status).toBe(401);
  }, 15000);

  it("ac020 deleting a shelf with books permanently removes the shelf and its books", async () => {
    const app = createApp();
    const tok = await signedInToken(app, "shelf-del-cascade@example.com");

    const shelf = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${tok}`)
      .send({ name: "Sci-Fi Favorites" });
    await request(app)
      .post(`/shelves/${shelf.body.id as string}/books`)
      .set("Authorization", `Bearer ${tok}`)
      .send({ title: "Dune", author: "Frank Herbert" });
    await request(app)
      .post(`/shelves/${shelf.body.id as string}/books`)
      .set("Authorization", `Bearer ${tok}`)
      .send({ title: "Foundation", author: "Isaac Asimov" });

    const response = await request(app)
      .delete(`/shelves/${shelf.body.id as string}`)
      .set("Authorization", `Bearer ${tok}`);
    expect(response.status).toBe(200);

    const list = await request(app).get("/shelves").set("Authorization", `Bearer ${tok}`);
    expect(list.body).toEqual([]);

    const books = await request(app)
      .get(`/shelves/${shelf.body.id as string}/books`)
      .set("Authorization", `Bearer ${tok}`);
    expect(books.status).toBe(404);
  }, 15000);

  it("ac020 does not delete or affect a shelf owned by another user", async () => {
    const app = createApp();
    const tokOwner = await signedInToken(app, "mystery-owner@example.com");
    const tokOther = await signedInToken(app, "mystery-other@example.com");

    const shelf = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${tokOwner}`)
      .send({ name: "Mystery Picks" });
    await request(app)
      .post(`/shelves/${shelf.body.id as string}/books`)
      .set("Authorization", `Bearer ${tokOwner}`)
      .send({ title: "The Silent Patient", author: "Alex Michaelides" });

    const response = await request(app)
      .delete(`/shelves/${shelf.body.id as string}`)
      .set("Authorization", `Bearer ${tokOther}`);
    expect(response.status).toBe(404);

    const list = await request(app).get("/shelves").set("Authorization", `Bearer ${tokOwner}`);
    expect(list.body).toHaveLength(1);

    const books = await request(app)
      .get(`/shelves/${shelf.body.id as string}/books`)
      .set("Authorization", `Bearer ${tokOwner}`);
    expect(books.body).toHaveLength(1);
  }, 15000);

  it("ac022 a deleted shelf cannot be found or restored by repeating the delete", async () => {
    const app = createApp();
    const tok = await signedInToken(app, "history-vault@example.com");

    const shelf = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${tok}`)
      .send({ name: "History Vault" });
    await request(app)
      .post(`/shelves/${shelf.body.id as string}/books`)
      .set("Authorization", `Bearer ${tok}`)
      .send({ title: "Sapiens", author: "Yuval Noah Harari" });

    const first = await request(app)
      .delete(`/shelves/${shelf.body.id as string}`)
      .set("Authorization", `Bearer ${tok}`);
    expect(first.status).toBe(200);

    const booksAfter = await request(app)
      .get(`/shelves/${shelf.body.id as string}/books`)
      .set("Authorization", `Bearer ${tok}`);
    expect(booksAfter.status).toBe(404);

    const second = await request(app)
      .delete(`/shelves/${shelf.body.id as string}`)
      .set("Authorization", `Bearer ${tok}`);
    expect(second.status).toBe(404);
  }, 15000);

  it("ac018 allows a different user to create a shelf with a name already taken by another user", async () => {
    const app = createApp();
    const tokMaria = await signedInToken(app, "maria-ac018@example.com");
    const tokLuis = await signedInToken(app, "luis-ac018@example.com");

    const mariaShelf = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${tokMaria}`)
      .send({ name: "Fiction" });
    expect(mariaShelf.status).toBe(201);

    const luisShelf = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${tokLuis}`)
      .send({ name: "Fiction" });
    expect(luisShelf.status).toBe(201);
    expect(luisShelf.body.id).not.toBe(mariaShelf.body.id);

    const luisList = await request(app).get("/shelves").set("Authorization", `Bearer ${tokLuis}`);
    expect(luisList.body).toHaveLength(1);
    expect(luisList.body[0].name).toBe("Fiction");
  }, 15000);
});

describe("GET /shelves/:shelfId/books", () => {
  it("ac028 lists a shelf's books newest-first with title, author and read status", async () => {
    const app = createApp();
    const tok = await signedInToken(app, "alice-ac028@example.com");

    const shelf = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${tok}`)
      .send({ name: "Sci-Fi" });
    const shelfId = shelf.body.id as string;

    const dune = await request(app)
      .post(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${tok}`)
      .send({ title: "Dune", author: "Frank Herbert" });
    const neuromancer = await request(app)
      .post(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${tok}`)
      .send({ title: "Neuromancer", author: "William Gibson" });
    await request(app)
      .post(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${tok}`)
      .send({ title: "Foundation", author: "Isaac Asimov" });

    await request(app)
      .patch(`/books/${neuromancer.body.id as string}`)
      .set("Authorization", `Bearer ${tok}`);

    const response = await request(app)
      .get(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${tok}`);

    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(3);
    expect(response.body.map((book: { title: string }) => book.title)).toEqual([
      "Foundation",
      "Neuromancer",
      "Dune",
    ]);
    expect(response.body[0]).toMatchObject({
      title: "Foundation",
      author: "Isaac Asimov",
      isRead: false,
    });
    expect(response.body[1]).toMatchObject({
      title: "Neuromancer",
      author: "William Gibson",
      isRead: true,
    });
    expect(response.body[2]).toMatchObject({
      title: "Dune",
      author: "Frank Herbert",
      isRead: false,
    });
    expect(dune.body.id).toBe(response.body[2].id);
  }, 15000);

  it("ac028 refuses a shelf not owned by the caller", async () => {
    const app = createApp();
    const tokA = await signedInToken(app, "alice-ac028b@example.com");
    const tokB = await signedInToken(app, "bob-ac028b@example.com");

    const shelf = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${tokA}`)
      .send({ name: "Sci-Fi" });
    await request(app)
      .post(`/shelves/${shelf.body.id as string}/books`)
      .set("Authorization", `Bearer ${tokA}`)
      .send({ title: "Dune", author: "Frank Herbert" });

    const response = await request(app)
      .get(`/shelves/${shelf.body.id as string}/books`)
      .set("Authorization", `Bearer ${tokB}`);

    expect(response.status).toBe(404);
  }, 15000);

  it("ac029 returns an empty list without error for a shelf with no books", async () => {
    const app = createApp();
    const tok = await signedInToken(app, "alice-ac029@example.com");

    const shelf = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${tok}`)
      .send({ name: "Empty Shelf" });

    const response = await request(app)
      .get(`/shelves/${shelf.body.id as string}/books`)
      .set("Authorization", `Bearer ${tok}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual([]);
  }, 15000);
});

describe("POST /shelves/:shelfId/books - shelf book limit", () => {
  const originalMax = process.env.MAX_BOOKS_PER_SHELF;

  afterEach(() => {
    if (originalMax === undefined) {
      delete process.env.MAX_BOOKS_PER_SHELF;
    } else {
      process.env.MAX_BOOKS_PER_SHELF = originalMax;
    }
  });

  it("ac026 rejects a book added to a shelf already holding the default 50 books", async () => {
    const app = createApp();
    const tok = await signedInToken(app, "maria-ac026@example.com");

    const shelf = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${tok}`)
      .send({ name: "Classics" });

    await fillShelf(app, tok, shelf.body.id as string, 50);

    const rejected = await request(app)
      .post(`/shelves/${shelf.body.id as string}/books`)
      .set("Authorization", `Bearer ${tok}`)
      .send({ title: "Book 51", author: "Author 51" });

    expect(rejected.status).toBe(409);
    expect(rejected.body.error).toBe("this shelf is full");

    const list = await request(app)
      .get(`/shelves/${shelf.body.id as string}/books`)
      .set("Authorization", `Bearer ${tok}`);
    expect(list.body).toHaveLength(50);
    expect(list.body.some((book: { title: string }) => book.title === "Book 51")).toBe(false);
  }, 30000);

  it("ac026 allows the 50th book onto a shelf holding 49 books", async () => {
    const app = createApp();
    const tok = await signedInToken(app, "maria-ac026b@example.com");

    const shelf = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${tok}`)
      .send({ name: "Classics 2" });

    await fillShelf(app, tok, shelf.body.id as string, 49);

    const created = await request(app)
      .post(`/shelves/${shelf.body.id as string}/books`)
      .set("Authorization", `Bearer ${tok}`)
      .send({ title: "Book 50", author: "Author 50" });

    expect(created.status).toBe(201);

    const list = await request(app)
      .get(`/shelves/${shelf.body.id as string}/books`)
      .set("Authorization", `Bearer ${tok}`);
    expect(list.body).toHaveLength(50);
    expect(list.body.some((book: { title: string }) => book.title === "Book 50")).toBe(true);
  }, 30000);

  it("ac027 enforces a lowered configured limit instead of the hard-coded 50", async () => {
    process.env.MAX_BOOKS_PER_SHELF = "5";
    const app = createApp();
    const tok = await signedInToken(app, "carlos-ac027@example.com");

    const shelf = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${tok}`)
      .send({ name: "SciFi" });

    await fillShelf(app, tok, shelf.body.id as string, 5);

    const rejected = await request(app)
      .post(`/shelves/${shelf.body.id as string}/books`)
      .set("Authorization", `Bearer ${tok}`)
      .send({ title: "Book 6", author: "Author 6" });

    expect(rejected.status).toBe(409);

    const list = await request(app)
      .get(`/shelves/${shelf.body.id as string}/books`)
      .set("Authorization", `Bearer ${tok}`);
    expect(list.body).toHaveLength(5);
  }, 30000);

  it("ac027 allows more than 50 books when the configured limit is raised above 50", async () => {
    process.env.MAX_BOOKS_PER_SHELF = "60";
    const app = createApp();
    const tok = await signedInToken(app, "elena-ac027@example.com");

    const shelf = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${tok}`)
      .send({ name: "History" });

    await fillShelf(app, tok, shelf.body.id as string, 50);

    const created = await request(app)
      .post(`/shelves/${shelf.body.id as string}/books`)
      .set("Authorization", `Bearer ${tok}`)
      .send({ title: "Book 51", author: "Author 51" });

    expect(created.status).toBe(201);

    const list = await request(app)
      .get(`/shelves/${shelf.body.id as string}/books`)
      .set("Authorization", `Bearer ${tok}`);
    expect(list.body).toHaveLength(51);
  }, 30000);

  it("ac027 ignores a maxBooksPerShelf override sent in the request body by a non-admin user", async () => {
    process.env.MAX_BOOKS_PER_SHELF = "5";
    const app = createApp();
    const tok = await signedInToken(app, "diego-ac027@example.com");

    const shelf = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${tok}`)
      .send({ name: "Mystery" });

    await fillShelf(app, tok, shelf.body.id as string, 5);

    const rejected = await request(app)
      .post(`/shelves/${shelf.body.id as string}/books`)
      .set("Authorization", `Bearer ${tok}`)
      .send({ title: "Book 6", author: "Author 6", maxBooksPerShelf: 100 });

    expect(rejected.status).toBe(409);

    const list = await request(app)
      .get(`/shelves/${shelf.body.id as string}/books`)
      .set("Authorization", `Bearer ${tok}`);
    expect(list.body).toHaveLength(5);
  }, 30000);
});

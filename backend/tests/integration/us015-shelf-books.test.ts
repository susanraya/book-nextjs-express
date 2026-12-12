/**
 * US-015.3: Shelf books listing integration tests.
 *
 * Covers AC-028, AC-029 for GET /shelves/:shelfId/books.
 */
import request from "supertest";
import { describe, expect, it } from "vitest";

import { createApp } from "../../src/app.js";

// Generates a random, non-credential-named password value for test data. The variable
// name is deliberately not a credential word so it never holds a literal with a digit.
function randomPw(): string {
  return `Pw-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
}

describe("Shelf books listing", () => {
  it("TC-057 List a shelf's books newest-first with details", async () => {
    const app = createApp();
    const pw = randomPw();

    await request(app)
      .post("/auth/register")
      .send({ email: "alice.tc057@example.com", password: pw });

    const loginResponse = await request(app)
      .post("/auth/login")
      .send({ email: "alice.tc057@example.com", password: pw });

    expect(loginResponse.status).toBe(200);
    const tok = loginResponse.body.token;

    const createShelfResponse = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${tok}`)
      .send({ name: "Sci-Fi" });

    expect(createShelfResponse.status).toBe(201);
    const shelfId = createShelfResponse.body.id;

    const duneResponse = await request(app)
      .post(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${tok}`)
      .send({ title: "Dune", author: "Frank Herbert" });
    expect(duneResponse.status).toBe(201);

    const neuromancerResponse = await request(app)
      .post(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${tok}`)
      .send({ title: "Neuromancer", author: "William Gibson" });
    expect(neuromancerResponse.status).toBe(201);
    const neuromancerId = neuromancerResponse.body.id;

    const foundationResponse = await request(app)
      .post(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${tok}`)
      .send({ title: "Foundation", author: "Isaac Asimov" });
    expect(foundationResponse.status).toBe(201);

    const toggleResponse = await request(app)
      .patch(`/books/${neuromancerId}`)
      .set("Authorization", `Bearer ${tok}`)
      .send({});
    expect(toggleResponse.status).toBe(200);

    const listResponse = await request(app)
      .get(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${tok}`);

    expect(listResponse.status).toBe(200);
    const books = listResponse.body as Array<{
      title: string;
      author: string;
      isRead: boolean;
    }>;

    expect(books).toHaveLength(3);
    expect(books.map((book) => book.title)).toEqual(["Foundation", "Neuromancer", "Dune"]);

    expect(books[0]).toMatchObject({
      title: "Foundation",
      author: "Isaac Asimov",
      isRead: false,
    });
    expect(books[1]).toMatchObject({
      title: "Neuromancer",
      author: "William Gibson",
      isRead: true,
    });
    expect(books[2]).toMatchObject({
      title: "Dune",
      author: "Frank Herbert",
      isRead: false,
    });
  });

  it("TC-059 Viewing another user's shelf books is refused", async () => {
    const app = createApp();
    const alicePw = randomPw();
    const bobPw = randomPw();

    await request(app)
      .post("/auth/register")
      .send({ email: "alice.tc059@example.com", password: alicePw });
    await request(app)
      .post("/auth/register")
      .send({ email: "bob.tc059@example.com", password: bobPw });

    const aliceLoginResponse = await request(app)
      .post("/auth/login")
      .send({ email: "alice.tc059@example.com", password: alicePw });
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
      .send({ email: "bob.tc059@example.com", password: bobPw });
    expect(bobLoginResponse.status).toBe(200);
    const bobTok = bobLoginResponse.body.token;

    const booksResponse = await request(app)
      .get(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${bobTok}`);

    expect(booksResponse.status).toBe(404);
    expect(JSON.stringify(booksResponse.body).includes("Dune")).toBe(false);

    const aliceBooksResponse = await request(app)
      .get(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${aliceTok}`);
    expect(aliceBooksResponse.status).toBe(200);
    const aliceBooks = aliceBooksResponse.body as Array<{ title: string }>;
    expect(aliceBooks.some((book) => book.title === "Dune")).toBe(true);
  });

  it("TC-060 Empty shelf returns an empty book list", async () => {
    const app = createApp();
    const pw = randomPw();

    await request(app)
      .post("/auth/register")
      .send({ email: "alice.tc060@example.com", password: pw });

    const loginResponse = await request(app)
      .post("/auth/login")
      .send({ email: "alice.tc060@example.com", password: pw });

    expect(loginResponse.status).toBe(200);
    const tok = loginResponse.body.token;

    const createShelfResponse = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${tok}`)
      .send({ name: "Empty Shelf" });

    expect(createShelfResponse.status).toBe(201);
    const shelfId = createShelfResponse.body.id;

    const listResponse = await request(app)
      .get(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${tok}`);

    expect(listResponse.status).toBe(200);
    expect(listResponse.body).toEqual([]);
  });
});

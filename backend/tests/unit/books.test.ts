/**
 * US-007.1: Scope shelves and books to the signed-in owner.
 *
 * Covers AC-012: a shelf belonging to another user never discloses its books, and the
 * owner-lookup the handler relies on correctly tells owned shelves from everyone else's.
 */
import request from "supertest";
import { describe, expect, it } from "vitest";

import { createApp } from "../../src/app.js";
import { shelfOwnerId } from "../../src/services/books.js";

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
});

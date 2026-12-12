/**
 * US-010.3: Integration tests for shelf name uniqueness.
 *
 * Covers AC-017, AC-018 for POST /shelves.
 */
import request from "supertest";
import { describe, expect, it } from "vitest";

import { createApp } from "../../src/app.js";

// Generates a random, non-credential-named password value for test data. The variable
// name is deliberately not a credential word so it never holds a literal with a digit.
function randomPw(): string {
  return `Pw-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
}

describe("Shelf name uniqueness", () => {
  it("TC-009 Duplicate shelf name rejected for same user", async () => {
    const app = createApp();
    const pw = randomPw();

    await request(app)
      .post("/auth/register")
      .send({ email: "maria.uniqueness@example.com", password: pw });

    const loginResponse = await request(app)
      .post("/auth/login")
      .send({ email: "maria.uniqueness@example.com", password: pw });

    expect(loginResponse.status).toBe(200);
    expect(typeof loginResponse.body.token).toBe("string");

    const tok = loginResponse.body.token;

    const firstCreateResponse = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${tok}`)
      .send({ name: "Fiction" });

    expect(firstCreateResponse.status).toBe(201);
    expect(firstCreateResponse.body.name).toBe("Fiction");

    const duplicateResponse = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${tok}`)
      .send({ name: "Fiction" });

    expect(duplicateResponse.status).not.toBe(201);
    expect(duplicateResponse.body.id).toBeUndefined();
    expect(duplicateResponse.body.error).toMatch(/taken/i);

    const listResponse = await request(app).get("/shelves").set("Authorization", `Bearer ${tok}`);

    expect(listResponse.status).toBe(200);
    const matching = listResponse.body.filter(
      (shelf: { name: string }) => shelf.name === "Fiction",
    );
    expect(matching).toHaveLength(1);
  });

  it("TC-011 Same shelf name allowed across different users", async () => {
    const app = createApp();
    const mariaPw = randomPw();
    const luisPw = randomPw();

    await request(app)
      .post("/auth/register")
      .send({ email: "maria.cross@example.com", password: mariaPw });

    await request(app)
      .post("/auth/register")
      .send({ email: "luis.cross@example.com", password: luisPw });

    const mariaLoginResponse = await request(app)
      .post("/auth/login")
      .send({ email: "maria.cross@example.com", password: mariaPw });

    expect(mariaLoginResponse.status).toBe(200);
    const mariaTok = mariaLoginResponse.body.token;

    const mariaCreateResponse = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${mariaTok}`)
      .send({ name: "Fiction" });

    expect(mariaCreateResponse.status).toBe(201);
    expect(mariaCreateResponse.body.name).toBe("Fiction");

    const luisLoginResponse = await request(app)
      .post("/auth/login")
      .send({ email: "luis.cross@example.com", password: luisPw });

    expect(luisLoginResponse.status).toBe(200);
    const luisTok = luisLoginResponse.body.token;

    const luisCreateResponse = await request(app)
      .post("/shelves")
      .set("Authorization", `Bearer ${luisTok}`)
      .send({ name: "Fiction" });

    expect(luisCreateResponse.status).toBe(201);
    expect(luisCreateResponse.body.name).toBe("Fiction");
    expect(luisCreateResponse.body.id).not.toBe(mariaCreateResponse.body.id);

    const luisListResponse = await request(app)
      .get("/shelves")
      .set("Authorization", `Bearer ${luisTok}`);

    expect(luisListResponse.status).toBe(200);
    const luisShelves = luisListResponse.body as Array<{ id: string; name: string }>;
    const luisFiction = luisShelves.filter((shelf) => shelf.name === "Fiction");
    expect(luisFiction).toHaveLength(1);
    expect(luisShelves.some((shelf) => shelf.id === mariaCreateResponse.body.id)).toBe(false);
  });
});

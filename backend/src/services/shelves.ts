/**
 * Shelf creation and listing logic for the shelves component.
 *
 * A shelf's name must be unique per owner; the uniqueness check and the insert are the
 * only place that rule lives.
 */
import { randomUUID } from "node:crypto";

import { and, asc, eq } from "drizzle-orm";

import type { ShelfOut } from "../api-models.js";
import { db } from "../db.js";
import { books, shelves } from "../schema.js";

/**
 * Deletes a shelf and every book on it. Callers must check the shelf's owner first:
 * this never checks, so it never rejects an unowned shelf itself.
 */
export async function deleteShelf(shelfId: string): Promise<void> {
  const database = await db();
  await database.delete(books).where(eq(books.shelfId, shelfId));
  await database.delete(shelves).where(eq(shelves.id, shelfId));
}

/** The signed-in user's own shelves, oldest first. */
export async function listShelves(userId: string): Promise<ShelfOut[]> {
  const database = await db();
  const rows = await database
    .select()
    .from(shelves)
    .where(eq(shelves.userId, userId))
    .orderBy(asc(shelves.createdAt));
  return rows.map(toShelfOut);
}

/** True when this user already has a shelf with this exact name. */
export async function shelfNameIsTaken(userId: string, name: string): Promise<boolean> {
  const database = await db();
  const rows = await database
    .select({ id: shelves.id })
    .from(shelves)
    .where(and(eq(shelves.userId, userId), eq(shelves.name, name)))
    .limit(1);
  return rows.length > 0;
}

/**
 * Creates a shelf for this user. Callers must check `shelfNameIsTaken` first: this never
 * checks, so it never rejects a duplicate itself.
 */
export async function createShelf(userId: string, name: string): Promise<ShelfOut> {
  const database = await db();
  const id = randomUUID();
  const createdAt = new Date();
  await database.insert(shelves).values({ id, userId, name, createdAt });
  return { id, name, createdAt: createdAt.toISOString() };
}

function toShelfOut(row: typeof shelves.$inferSelect): ShelfOut {
  return { id: row.id, name: row.name, createdAt: row.createdAt.toISOString() };
}

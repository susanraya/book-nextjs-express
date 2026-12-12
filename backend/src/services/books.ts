/**
 * Book creation and listing logic for the books component.
 *
 * A book always belongs to a shelf; ownership of the book is always checked through the
 * shelf it is on (`shelfOwnerId`), never stored redundantly on the book itself.
 */
import { randomUUID } from "node:crypto";

import { desc, eq } from "drizzle-orm";

import { db } from "../db.js";
import { books, shelves } from "../schema.js";

/** A book as returned by the API. */
export interface BookOut {
  id: string;
  title: string;
  author: string;
  isRead: boolean;
  createdAt: string;
}

/** The most books a single shelf may hold, from `MAX_BOOKS_PER_SHELF` (default 50). */
export function maxBooksPerShelf(): number {
  const raw = Number(process.env.MAX_BOOKS_PER_SHELF);
  return Number.isFinite(raw) && raw > 0 ? raw : 50;
}

/** The id of the user who owns this shelf, or null when the shelf does not exist. */
export async function shelfOwnerId(shelfId: string): Promise<string | null> {
  const database = await db();
  const rows = await database
    .select({ userId: shelves.userId })
    .from(shelves)
    .where(eq(shelves.id, shelfId))
    .limit(1);
  return rows[0]?.userId ?? null;
}

/** The books on a shelf, newest first. */
export async function listBooks(shelfId: string): Promise<BookOut[]> {
  const database = await db();
  const rows = await database
    .select()
    .from(books)
    .where(eq(books.shelfId, shelfId))
    .orderBy(desc(books.createdAt));
  return rows.map(toBookOut);
}

/** How many books are already on this shelf. */
export async function countBooks(shelfId: string): Promise<number> {
  const database = await db();
  const rows = await database
    .select({ id: books.id })
    .from(books)
    .where(eq(books.shelfId, shelfId));
  return rows.length;
}

/**
 * Adds a not-read book to a shelf. Callers must check the shelf's owner and its book
 * count against `maxBooksPerShelf()` first: this never checks either, so it never
 * rejects a full shelf or an unowned one itself.
 */
export async function createBook(shelfId: string, title: string, author: string): Promise<BookOut> {
  const database = await db();
  const id = randomUUID();
  const createdAt = new Date();
  await database.insert(books).values({ id, shelfId, title, author, isRead: false, createdAt });
  return { id, title, author, isRead: false, createdAt: createdAt.toISOString() };
}

/**
 * The id of the user who owns the shelf a book is on, or null when the book does not
 * exist. Ownership of a book is always checked through its shelf, never redundantly.
 */
export async function bookOwnerId(bookId: string): Promise<string | null> {
  const database = await db();
  const rows = await database
    .select({ userId: shelves.userId })
    .from(books)
    .innerJoin(shelves, eq(books.shelfId, shelves.id))
    .where(eq(books.id, bookId))
    .limit(1);
  return rows[0]?.userId ?? null;
}

/**
 * Toggles a book's read status and returns the updated book, or null when the book does
 * not exist. Callers must check the book's owner first: this never checks itself.
 */
export async function toggleBook(bookId: string): Promise<BookOut | null> {
  const database = await db();
  const rows = await database.select().from(books).where(eq(books.id, bookId)).limit(1);
  const row = rows[0];
  if (!row) {
    return null;
  }
  const [updated] = await database
    .update(books)
    .set({ isRead: !row.isRead })
    .where(eq(books.id, bookId))
    .returning();
  return updated ? toBookOut(updated) : null;
}

/**
 * Deletes a book permanently. Callers must check the book's owner first: this never
 * checks itself.
 */
export async function deleteBook(bookId: string): Promise<void> {
  const database = await db();
  await database.delete(books).where(eq(books.id, bookId));
}

function toBookOut(row: typeof books.$inferSelect): BookOut {
  return {
    id: row.id,
    title: row.title,
    author: row.author,
    isRead: row.isRead,
    createdAt: row.createdAt.toISOString(),
  };
}

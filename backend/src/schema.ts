/**
 * Drizzle tables.
 *
 * `db()` creates every table exported from this module the first time it connects, in
 * dependency order; it never alters or drops one.
 */
import { boolean, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

/** A registered account: an email with its password, stored only as a hash. */
export const users = pgTable("users", {
  id: uuid("id").primaryKey(),
  email: text("email").notNull(),
  passwordHash: text("password_hash").notNull(),
});

/**
 * An issued session token, naming the account it signs in. `expiresAt` is when the
 * session stops being usable on its own; signing out removes the row outright so neither
 * a revoked nor an expired session is ever found by `userFromToken`.
 */
export const sessions = pgTable("sessions", {
  token: text("token").primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id),
  expiresAt: timestamp("expires_at", { mode: "date" }).notNull(),
});

/** A shelf belonging to a user; its name is unique per owner (enforced in the service). */
export const shelves = pgTable("shelves", {
  id: uuid("id").primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id),
  name: text("name").notNull(),
  createdAt: timestamp("created_at", { mode: "date" }).notNull(),
});

/** A book on a shelf; deleting the shelf is expected to cascade to its books. */
export const books = pgTable("books", {
  id: uuid("id").primaryKey(),
  shelfId: uuid("shelf_id")
    .notNull()
    .references(() => shelves.id),
  title: text("title").notNull(),
  author: text("author").notNull(),
  isRead: boolean("is_read").notNull(),
  createdAt: timestamp("created_at", { mode: "date" }).notNull(),
});

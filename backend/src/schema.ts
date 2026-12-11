/**
 * Drizzle tables.
 *
 * `db()` creates every table exported from this module the first time it connects, in
 * dependency order; it never alters or drops one.
 */
import { pgTable, text, uuid } from "drizzle-orm/pg-core";

/** A registered account: an email with its password, stored only as a hash. */
export const users = pgTable("users", {
  id: uuid("id").primaryKey(),
  email: text("email").notNull(),
  passwordHash: text("password_hash").notNull(),
});

/** An issued session token, naming the account it signs in. */
export const sessions = pgTable("sessions", {
  token: text("token").primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id),
});

/**
 * Runs before every test file. Each test starts on an empty in-memory PostgreSQL (PGlite)
 * of its own, so no test sees the rows another one made: the Vitest config leaves
 * `DATABASE_URL` empty, and the database is closed before each test. Rows the app makes
 * when its tables are empty are made again on the next `db()`.
 */
import { afterAll, beforeEach } from "vitest";

import { closeDatabase } from "../src/db.js";

beforeEach(async () => {
  await closeDatabase();
});

afterAll(async () => {
  await closeDatabase();
});

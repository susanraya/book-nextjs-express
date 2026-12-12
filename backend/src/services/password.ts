/**
 * Password hashing.
 *
 * A password is never stored or compared in plaintext: only its bcrypt hash is ever
 * written to the database, and verifying a sign-in attempt only ever compares against
 * that hash.
 */
import bcrypt from "bcryptjs";

const HASH_ROUNDS = 10;

/** Hashes a plaintext password. The result, never the plaintext, is what gets stored. */
export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, HASH_ROUNDS);
}

/** True when the plaintext password matches the stored hash. */
export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

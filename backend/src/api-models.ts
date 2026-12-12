/**
 * The API's request and response schemas, as zod schemas.
 *
 * Each schema is registered with `.openapi(...)` so it appears, named, in the
 * generated OpenAPI document and therefore in the generated frontend client.
 */
import { extendZodWithOpenApi } from "@asteasolutions/zod-to-openapi";
import { z } from "zod";

extendZodWithOpenApi(z);

/** The body of every error response, whatever the endpoint. */
export const ErrorResponse = z
  .object({
    error: z
      .string()
      .openapi({ description: "A human-readable error message", example: "email already in use" }),
  })
  .openapi("ErrorResponse");
export type ErrorResponse = z.infer<typeof ErrorResponse>;

/** The signed-in user, as returned by auth endpoints. */
export const AuthUser = z
  .object({
    id: z.string().uuid().openapi({ description: "The user's id" }),
    email: z.string().email().openapi({ description: "The user's email" }),
  })
  .openapi("AuthUser");
export type AuthUser = z.infer<typeof AuthUser>;

/** The body of POST /auth/register. */
export const RegisterIn = z
  .object({
    email: z.string().email().openapi({ description: "The email to register with" }),
    password: z
      .string()
      .min(1)
      .openapi({ description: "The password to sign in with, stored only as a hash" }),
  })
  .openapi("RegisterIn");
export type RegisterIn = z.infer<typeof RegisterIn>;

/** The response of POST /auth/register: the new session and the account it signed in. */
export const RegisterOut = z
  .object({
    token: z
      .string()
      .openapi({ description: "An opaque session token to send as the bearer on later calls" }),
    user: AuthUser,
  })
  .openapi("RegisterOut");
export type RegisterOut = z.infer<typeof RegisterOut>;

/** The response of POST /auth/logout: confirms the session was ended. */
export const LogoutOut = z
  .object({
    message: z
      .string()
      .openapi({ description: "Confirms the session was ended", example: "signed out" }),
  })
  .openapi("LogoutOut");
export type LogoutOut = z.infer<typeof LogoutOut>;

/** The body of POST /auth/login. */
export const LoginIn = z
  .object({
    email: z.string().email().openapi({ description: "The email to sign in with" }),
    password: z.string().min(1).openapi({ description: "The password to sign in with" }),
  })
  .openapi("LoginIn");
export type LoginIn = z.infer<typeof LoginIn>;

/** The response of POST /auth/login: the new session and the account it signed in. */
export const LoginOut = z
  .object({
    token: z
      .string()
      .openapi({ description: "An opaque session token to send as the bearer on later calls" }),
    user: AuthUser,
  })
  .openapi("LoginOut");
export type LoginOut = z.infer<typeof LoginOut>;

/** A shelf belonging to the signed-in user. */
export const ShelfOut = z
  .object({
    id: z.string().uuid().openapi({ description: "The shelf's id" }),
    name: z.string().openapi({ description: "The shelf's name", example: "Classic Novels" }),
    createdAt: z.string().datetime().openapi({ description: "When the shelf was created" }),
  })
  .openapi("ShelfOut");
export type ShelfOut = z.infer<typeof ShelfOut>;

/** The response of GET /shelves: the signed-in user's own shelves. */
export const ShelfListOut = z.array(ShelfOut).openapi("ShelfListOut");
export type ShelfListOut = z.infer<typeof ShelfListOut>;

/** The body of POST /shelves. */
export const ShelfIn = z
  .object({
    name: z
      .string()
      .min(1)
      .max(100)
      .openapi({ description: "The shelf's name, non-empty and up to 100 characters" }),
  })
  .openapi("ShelfIn");
export type ShelfIn = z.infer<typeof ShelfIn>;

/** A book on one of the signed-in user's shelves. */
export const BookOut = z
  .object({
    id: z.string().uuid().openapi({ description: "The book's id" }),
    title: z.string().openapi({ description: "The book's title", example: "Gone Girl" }),
    author: z.string().openapi({ description: "The book's author", example: "Gillian Flynn" }),
    isRead: z.boolean().openapi({ description: "Whether the book has been marked as read" }),
    createdAt: z
      .string()
      .datetime()
      .openapi({ description: "When the book was added to the shelf" }),
  })
  .openapi("BookOut");
export type BookOut = z.infer<typeof BookOut>;

/** The response of GET /shelves/:shelfId/books: the shelf's books, newest-first. */
export const BookListOut = z.array(BookOut).openapi("BookListOut");
export type BookListOut = z.infer<typeof BookListOut>;

/** The body of POST /shelves/:shelfId/books. */
export const BookIn = z
  .object({
    title: z
      .string()
      .min(1)
      .max(255)
      .openapi({ description: "The book's title, non-empty and up to 255 characters" }),
    author: z
      .string()
      .min(1)
      .max(255)
      .openapi({ description: "The book's author, non-empty and up to 255 characters" }),
  })
  .openapi("BookIn");
export type BookIn = z.infer<typeof BookIn>;

/** The response confirming a shelf or a book was deleted. */
export const DeleteOut = z
  .object({
    message: z
      .string()
      .openapi({ description: "Confirms the resource was deleted", example: "shelf deleted" }),
  })
  .openapi("DeleteOut");
export type DeleteOut = z.infer<typeof DeleteOut>;

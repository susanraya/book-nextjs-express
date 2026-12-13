/**
 * Handlers for API.
 *
 * Endpoints the approved API spec declares without naming a component that owns them.
 *
 * Every handler is a stub returning a placeholder. The shape comes from the approved
 * API spec; the behaviour does not exist yet.
 */
import { Router } from "express";

import {
  AuthUser,
  BookIn,
  BookListOut,
  BookOut,
  DeleteOut,
  ErrorResponse,
  LoginIn,
  LoginOut,
  LogoutOut,
} from "../api-models.js";
import { revokeSession, signIn, userFromToken } from "../auth/service.js";
import {
  bookOwnerId,
  countBooks,
  createBook,
  deleteBook,
  listBooks,
  maxBooksPerShelf,
  shelfOwnerId,
  toggleBook,
} from "../services/books.js";
import { deleteShelf } from "../services/shelves.js";
import { ERRORS } from "../errors.js";
import { registry } from "../openapi.js";

export const router = Router();

function bearerToken(req: { header(name: string): string | undefined }): string | undefined {
  const header = req.header("authorization") ?? "";
  return header.startsWith("Bearer ") ? header.slice("Bearer ".length) : undefined;
}

/** Sign in with email and password. Returns an opaque session token in the body on success; a wrong email or password returns a single generic message. */
registry.registerPath({
  method: "post",
  path: "/auth/login",
  operationId: "post_auth_login",
  summary:
    "Sign in with email and password. Returns an opaque session token in the body on success; a wrong email or password returns a single generic message.",
  request: {
    body: { content: { "application/json": { schema: LoginIn } } },
  },
  responses: {
    200: {
      description: "Signed in",
      content: { "application/json": { schema: LoginOut } },
    },
    401: {
      description: ERRORS.INVALID_CREDENTIALS.message,
      content: { "application/json": { schema: ErrorResponse } },
    },
  },
});
router.post("/auth/login", async (req, res) => {
  const parsed = LoginIn.safeParse(req.body);
  if (!parsed.success) {
    res
      .status(ERRORS.INVALID_CREDENTIALS.status)
      .json({ error: ERRORS.INVALID_CREDENTIALS.message });
    return;
  }

  const { email, password } = parsed.data;
  const signedIn = await signIn(email, password);
  if (!signedIn) {
    res
      .status(ERRORS.INVALID_CREDENTIALS.status)
      .json({ error: ERRORS.INVALID_CREDENTIALS.message });
    return;
  }

  res.json(signedIn);
});

/** Sign out: revokes the current session token server-side. */
registry.registerPath({
  method: "post",
  path: "/auth/logout",
  operationId: "post_auth_logout",
  summary: "Sign out: revokes the current session token server-side.",
  responses: {
    200: {
      description: "Session ended",
      content: { "application/json": { schema: LogoutOut } },
    },
    401: {
      description: ERRORS.UNAUTHORIZED.message,
      content: { "application/json": { schema: ErrorResponse } },
    },
  },
});
router.post("/auth/logout", async (req, res) => {
  const header = req.header("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice("Bearer ".length) : undefined;
  const user = await userFromToken(token);
  if (!user || !token) {
    res.status(ERRORS.UNAUTHORIZED.status).json({ error: ERRORS.UNAUTHORIZED.message });
    return;
  }

  await revokeSession(token);
  res.json({ message: "signed out" });
});

/** Returns the signed-in user; used to confirm a valid session and gate the SPA. */
registry.registerPath({
  method: "get",
  path: "/me",
  operationId: "get_me",
  summary: "Returns the signed-in user; used to confirm a valid session and gate the SPA.",
  responses: {
    200: {
      description: "The signed-in user",
      content: { "application/json": { schema: AuthUser } },
    },
    401: {
      description: ERRORS.UNAUTHORIZED.message,
      content: { "application/json": { schema: ErrorResponse } },
    },
  },
});
router.get("/me", async (req, res) => {
  const header = req.header("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice("Bearer ".length) : undefined;
  const user = await userFromToken(token);
  if (!user) {
    res.status(ERRORS.UNAUTHORIZED.status).json({ error: ERRORS.UNAUTHORIZED.message });
    return;
  }
  res.json(user);
});

/** Delete one of the user's shelves, cascading to its books. A shelf not owned by the user returns 'not found'. The confirmation prompt is handled in the UI. */
registry.registerPath({
  method: "delete",
  path: "/shelves/:shelfId",
  operationId: "delete_shelves_shelfid",
  summary:
    "Delete one of the user's shelves, cascading to its books. A shelf not owned by the user returns 'not found'. The confirmation prompt is handled in the UI.",
  responses: {
    200: {
      description: "Shelf deleted",
      content: { "application/json": { schema: DeleteOut } },
    },
    401: {
      description: ERRORS.UNAUTHORIZED.message,
      content: { "application/json": { schema: ErrorResponse } },
    },
    404: {
      description: ERRORS.NOT_FOUND.message,
      content: { "application/json": { schema: ErrorResponse } },
    },
  },
});
router.delete("/shelves/:shelfId", async (req, res) => {
  const user = await userFromToken(bearerToken(req));
  if (!user) {
    res.status(ERRORS.UNAUTHORIZED.status).json({ error: ERRORS.UNAUTHORIZED.message });
    return;
  }

  const ownerId = await shelfOwnerId(req.params.shelfId);
  if (!ownerId || ownerId !== user.id) {
    res.status(ERRORS.NOT_FOUND.status).json({ error: ERRORS.NOT_FOUND.message });
    return;
  }

  await deleteShelf(req.params.shelfId);
  res.json({ message: "shelf deleted" });
});

/** List the books on one of the user's shelves, newest-first, each with title, author and read status. An empty shelf returns an empty list. A shelf not owned returns 'not found'. */
registry.registerPath({
  method: "get",
  path: "/shelves/:shelfId/books",
  operationId: "get_shelves_shelfid_books",
  summary:
    "List the books on one of the user's shelves, newest-first, each with title, author and read status. An empty shelf returns an empty list. A shelf not owned returns 'not found'.",
  responses: {
    200: {
      description: "The shelf's books, newest-first",
      content: { "application/json": { schema: BookListOut } },
    },
    401: {
      description: ERRORS.UNAUTHORIZED.message,
      content: { "application/json": { schema: ErrorResponse } },
    },
    404: {
      description: ERRORS.NOT_FOUND.message,
      content: { "application/json": { schema: ErrorResponse } },
    },
  },
});
router.get("/shelves/:shelfId/books", async (req, res) => {
  const user = await userFromToken(bearerToken(req));
  if (!user) {
    res.status(ERRORS.UNAUTHORIZED.status).json({ error: ERRORS.UNAUTHORIZED.message });
    return;
  }

  const ownerId = await shelfOwnerId(req.params.shelfId);
  if (!ownerId || ownerId !== user.id) {
    res.status(ERRORS.NOT_FOUND.status).json({ error: ERRORS.NOT_FOUND.message });
    return;
  }

  const result = await listBooks(req.params.shelfId);
  res.json(result);
});

/** Add a not-read book with required title and author (each up to 255 chars) to the user's shelf. Rejects when the shelf is full per MAX_BOOKS_PER_SHELF. */
registry.registerPath({
  method: "post",
  path: "/shelves/:shelfId/books",
  operationId: "post_shelves_shelfid_books",
  summary:
    "Add a not-read book with required title and author (each up to 255 chars) to the user's shelf. Rejects when the shelf is full per MAX_BOOKS_PER_SHELF.",
  request: {
    body: { content: { "application/json": { schema: BookIn } } },
  },
  responses: {
    201: {
      description: "Book added",
      content: { "application/json": { schema: BookOut } },
    },
    400: {
      description: ERRORS.INVALID_BOOK.message,
      content: { "application/json": { schema: ErrorResponse } },
    },
    401: {
      description: ERRORS.UNAUTHORIZED.message,
      content: { "application/json": { schema: ErrorResponse } },
    },
    404: {
      description: ERRORS.NOT_FOUND.message,
      content: { "application/json": { schema: ErrorResponse } },
    },
    409: {
      description: ERRORS.SHELF_FULL.message,
      content: { "application/json": { schema: ErrorResponse } },
    },
  },
});
router.post("/shelves/:shelfId/books", async (req, res) => {
  const user = await userFromToken(bearerToken(req));
  if (!user) {
    res.status(ERRORS.UNAUTHORIZED.status).json({ error: ERRORS.UNAUTHORIZED.message });
    return;
  }

  const ownerId = await shelfOwnerId(req.params.shelfId);
  if (!ownerId || ownerId !== user.id) {
    res.status(ERRORS.NOT_FOUND.status).json({ error: ERRORS.NOT_FOUND.message });
    return;
  }

  const parsed = BookIn.safeParse(req.body);
  if (!parsed.success) {
    res.status(ERRORS.INVALID_BOOK.status).json({ error: ERRORS.INVALID_BOOK.message });
    return;
  }

  const existing = await countBooks(req.params.shelfId);
  if (existing >= maxBooksPerShelf()) {
    res.status(ERRORS.SHELF_FULL.status).json({ error: ERRORS.SHELF_FULL.message });
    return;
  }

  const { title, author } = parsed.data;
  const book = await createBook(req.params.shelfId, title, author);
  res.status(201).json(book);
});

/** Toggle a book's read status. A book not owned by the user returns 'not found'. */
registry.registerPath({
  method: "patch",
  path: "/books/:bookId",
  operationId: "patch_books_bookid",
  summary: "Toggle a book's read status. A book not owned by the user returns 'not found'.",
  responses: {
    200: {
      description: "The book, with its read status toggled",
      content: { "application/json": { schema: BookOut } },
    },
    401: {
      description: ERRORS.UNAUTHORIZED.message,
      content: { "application/json": { schema: ErrorResponse } },
    },
    404: {
      description: ERRORS.NOT_FOUND.message,
      content: { "application/json": { schema: ErrorResponse } },
    },
  },
});
router.patch("/books/:bookId", async (req, res) => {
  const user = await userFromToken(bearerToken(req));
  if (!user) {
    res.status(ERRORS.UNAUTHORIZED.status).json({ error: ERRORS.UNAUTHORIZED.message });
    return;
  }

  const ownerId = await bookOwnerId(req.params.bookId);
  if (!ownerId || ownerId !== user.id) {
    res.status(ERRORS.NOT_FOUND.status).json({ error: ERRORS.NOT_FOUND.message });
    return;
  }

  const book = await toggleBook(req.params.bookId);
  if (!book) {
    res.status(ERRORS.NOT_FOUND.status).json({ error: ERRORS.NOT_FOUND.message });
    return;
  }
  res.json(book);
});

/** Delete one of the user's books permanently. A book not owned returns 'not found'. The confirmation prompt is handled in the UI. */
registry.registerPath({
  method: "delete",
  path: "/books/:bookId",
  operationId: "delete_books_bookid",
  summary:
    "Delete one of the user's books permanently. A book not owned returns 'not found'. The confirmation prompt is handled in the UI.",
  responses: {
    200: {
      description: "Book deleted",
      content: { "application/json": { schema: DeleteOut } },
    },
    401: {
      description: ERRORS.UNAUTHORIZED.message,
      content: { "application/json": { schema: ErrorResponse } },
    },
    404: {
      description: ERRORS.NOT_FOUND.message,
      content: { "application/json": { schema: ErrorResponse } },
    },
  },
});
router.delete("/books/:bookId", async (req, res) => {
  const user = await userFromToken(bearerToken(req));
  if (!user) {
    res.status(ERRORS.UNAUTHORIZED.status).json({ error: ERRORS.UNAUTHORIZED.message });
    return;
  }

  const ownerId = await bookOwnerId(req.params.bookId);
  if (!ownerId || ownerId !== user.id) {
    res.status(ERRORS.NOT_FOUND.status).json({ error: ERRORS.NOT_FOUND.message });
    return;
  }

  await deleteBook(req.params.bookId);
  res.json({ message: "book deleted" });
});

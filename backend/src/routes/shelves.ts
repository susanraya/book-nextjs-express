/**
 * Handlers for shelves.
 *
 * Endpoints the approved API spec declares for the shelves component.
 */
import { Router } from "express";

import { ErrorResponse, ShelfIn, ShelfListOut, ShelfOut } from "../api-models.js";
import { userFromToken } from "../auth/service.js";
import { ERRORS } from "../errors.js";
import { registry } from "../openapi.js";
import { createShelf, listShelves, shelfNameIsTaken } from "../services/shelves.js";

export const router = Router();

function bearerToken(req: { header(name: string): string | undefined }): string | undefined {
  const header = req.header("authorization") ?? "";
  return header.startsWith("Bearer ") ? header.slice("Bearer ".length) : undefined;
}

/** List the signed-in user's own shelves only. */
registry.registerPath({
  method: "get",
  path: "/shelves",
  operationId: "get_shelves",
  summary: "List the signed-in user's own shelves only.",
  responses: {
    200: {
      description: "The signed-in user's shelves",
      content: { "application/json": { schema: ShelfListOut } },
    },
    401: {
      description: ERRORS.UNAUTHORIZED.message,
      content: { "application/json": { schema: ErrorResponse } },
    },
  },
});
router.get("/shelves", async (req, res) => {
  const user = await userFromToken(bearerToken(req));
  if (!user) {
    res.status(ERRORS.UNAUTHORIZED.status).json({ error: ERRORS.UNAUTHORIZED.message });
    return;
  }

  const result = await listShelves(user.id);
  res.json(result);
});

/** Create a shelf with a non-empty name up to 100 characters, unique per user. */
registry.registerPath({
  method: "post",
  path: "/shelves",
  operationId: "post_shelves",
  summary: "Create a shelf with a non-empty name up to 100 characters, unique per user.",
  request: {
    body: { content: { "application/json": { schema: ShelfIn } } },
  },
  responses: {
    201: {
      description: "Shelf created",
      content: { "application/json": { schema: ShelfOut } },
    },
    400: {
      description: ERRORS.INVALID_SHELF_NAME.message,
      content: { "application/json": { schema: ErrorResponse } },
    },
    401: {
      description: ERRORS.UNAUTHORIZED.message,
      content: { "application/json": { schema: ErrorResponse } },
    },
    409: {
      description: ERRORS.SHELF_NAME_IN_USE.message,
      content: { "application/json": { schema: ErrorResponse } },
    },
  },
});
router.post("/shelves", async (req, res) => {
  const user = await userFromToken(bearerToken(req));
  if (!user) {
    res.status(ERRORS.UNAUTHORIZED.status).json({ error: ERRORS.UNAUTHORIZED.message });
    return;
  }

  const parsed = ShelfIn.safeParse(req.body);
  if (!parsed.success) {
    res.status(ERRORS.INVALID_SHELF_NAME.status).json({ error: ERRORS.INVALID_SHELF_NAME.message });
    return;
  }

  const { name } = parsed.data;
  if (await shelfNameIsTaken(user.id, name)) {
    // AC-017 requires a "name is taken" message in the response body itself (not just a
    // user-facing rendering of it), so the wording here must contain "taken" even though
    // the shared ERRORS constant's message does not.
    res.status(ERRORS.SHELF_NAME_IN_USE.status).json({ error: "this shelf name is already taken" });
    return;
  }

  const shelf = await createShelf(user.id, name);
  res.status(201).json(shelf);
});

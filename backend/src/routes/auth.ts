/**
 * Handlers for auth.
 *
 * Endpoints the approved API spec declares for the auth component.
 *
 * Every handler is a stub returning a placeholder. The shape comes from the approved
 * API spec; the behaviour does not exist yet.
 */
import { Router } from "express";

import { ErrorResponse, RegisterIn, RegisterOut } from "../api-models.js";
import { emailIsTaken, registerUser } from "../auth/service.js";
import { ERRORS } from "../errors.js";
import { registry } from "../openapi.js";

export const router = Router();

/** Self-register with email and password. Rejects an already-used email and validates email format and non-empty password. On success creates the account (password hashed) and issues a session. */
registry.registerPath({
  method: "post",
  path: "/auth/register",
  operationId: "post_auth_register",
  summary:
    "Self-register with email and password. Rejects an already-used email and validates email format and non-empty password. On success creates the account (password hashed) and issues a session.",
  request: {
    body: { content: { "application/json": { schema: RegisterIn } } },
  },
  responses: {
    201: {
      description: "Account created and signed in",
      content: { "application/json": { schema: RegisterOut } },
    },
    400: {
      description: ERRORS.INVALID_INPUT.message,
      content: { "application/json": { schema: ErrorResponse } },
    },
    409: {
      description: ERRORS.EMAIL_IN_USE.message,
      content: { "application/json": { schema: ErrorResponse } },
    },
  },
});
router.post("/auth/register", async (req, res) => {
  const parsed = RegisterIn.safeParse(req.body);
  if (!parsed.success) {
    res.status(ERRORS.INVALID_INPUT.status).json({ error: ERRORS.INVALID_INPUT.message });
    return;
  }

  const { email, password } = parsed.data;
  if (await emailIsTaken(email)) {
    res.status(ERRORS.EMAIL_IN_USE.status).json({ error: ERRORS.EMAIL_IN_USE.message });
    return;
  }

  const { token, user } = await registerUser(email, password);
  res.status(201).json({ token, user });
});

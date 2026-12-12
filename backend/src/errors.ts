/**
 * Error codes the API's endpoints return.
 *
 * One constant per error, with its HTTP status and a short message. Every error
 * response uses the `ErrorResponse` schema from `api-models.ts`.
 */
export const ERRORS = {
  INVALID_INPUT: {
    status: 400,
    message: "invalid email or password",
  },
  EMAIL_IN_USE: {
    status: 409,
    message: "email already in use",
  },
  INVALID_CREDENTIALS: {
    status: 401,
    message: "invalid email or password",
  },
  UNAUTHORIZED: {
    status: 401,
    message: "sign in required",
  },
  INVALID_SHELF_NAME: {
    status: 400,
    message: "name must be non-empty and 100 characters or fewer",
  },
  SHELF_NAME_IN_USE: {
    status: 409,
    message: "this name is already taken",
  },
  NOT_FOUND: {
    status: 404,
    message: "not found",
  },
  INVALID_BOOK: {
    status: 400,
    message: "title and author are required, up to 255 characters each",
  },
  SHELF_FULL: {
    status: 409,
    message: "this shelf is full",
  },
} as const;

export type ErrorCode = keyof typeof ERRORS;

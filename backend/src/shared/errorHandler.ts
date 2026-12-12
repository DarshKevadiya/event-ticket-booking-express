import type { ErrorRequestHandler, RequestHandler } from 'express';
import { AppError, badRequest, notFound } from './errors.js';

export const unknownRouteHandler: RequestHandler = (req) => {
  throw notFound(`No route for ${req.method} ${req.path}`);
};

/** Turns every error into the same JSON shape without leaking internals. */
export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  const known = toAppError(error);
  if (!known) console.error(error);

  const { status, code, message, fields } =
    known ?? new AppError(500, 'INTERNAL_ERROR', 'Something went wrong. Please try again.');
  res.status(status).json({ error: { code, message, ...(fields && { fields }) } });
};

function toAppError(error: unknown): AppError | undefined {
  if (error instanceof AppError) return error;
  // Raised by express.json() when the body is not valid JSON.
  if (error instanceof SyntaxError && 'body' in error) {
    return badRequest('INVALID_JSON', 'The request body is not valid JSON.');
  }
  return undefined;
}

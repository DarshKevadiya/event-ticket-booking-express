import { z } from 'zod';
import { badRequest, type FieldErrors, notFound } from './errors.js';

/** Parses untrusted input, or throws a 400 that names each invalid field. */
export function validate<T extends z.ZodType>(schema: T, input: unknown): z.output<T> {
  const result = schema.safeParse(input ?? {});
  if (result.success) return result.data;

  const fields: FieldErrors = {};
  for (const issue of result.error.issues) {
    const field = issue.path.join('.') || 'request';
    fields[field] ??= issue.message;
  }
  throw badRequest('VALIDATION_ERROR', Object.values(fields).join(' '), fields);
}

/** An id that is not a UUID cannot exist, so it gets the same 404 as an unknown one. */
export function parseId(value: unknown, resource: string): string {
  const result = z.guid().safeParse(value);
  if (!result.success) throw notFound(`${resource} not found.`);
  return result.data;
}

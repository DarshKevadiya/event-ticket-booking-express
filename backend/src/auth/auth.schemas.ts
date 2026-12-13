import { z } from 'zod';

const BCRYPT_MAX_BYTES = 72;

export const emailSchema = z
  .string('Email is required.')
  .trim()
  .toLowerCase()
  .pipe(z.email('Enter a valid email address.'));

export const registerSchema = z.object({
  name: z
    .string('Name is required.')
    .trim()
    .min(1, 'Name is required.')
    .max(100, 'Name must be at most 100 characters.'),
  email: emailSchema,
  password: z
    .string('Password is required.')
    .min(8, 'Password must be at least 8 characters.')
    // bcrypt silently ignores everything after 72 bytes.
    .refine((value) => Buffer.byteLength(value) <= BCRYPT_MAX_BYTES, 'Password is too long.'),
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string('Password is required.').min(1, 'Password is required.'),
});

export type RegisterInput = z.output<typeof registerSchema>;
export type LoginInput = z.output<typeof loginSchema>;

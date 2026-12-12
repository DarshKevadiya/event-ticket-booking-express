import bcrypt from 'bcryptjs';
import type { Config } from '../config.js';
import type { Queryable } from '../db/database.js';
import { validate } from '../shared/validation.js';
import { registerSchema } from './auth.schemas.js';
import { findUserByEmail, insertUser, promoteToAdmin } from './user.repository.js';

/**
 * Creates an admin account, or promotes the user who already has this email.
 * Only reachable from the command line: the API never grants the admin role.
 */
export async function createOrPromoteAdmin(
  db: Queryable,
  config: Config,
  input: unknown,
): Promise<'created' | 'promoted'> {
  const { name, email, password } = validate(registerSchema, input);
  const existing = await findUserByEmail(db, email);
  if (existing) {
    await promoteToAdmin(db, existing.id);
    return 'promoted';
  }
  const passwordHash = await bcrypt.hash(password, config.bcryptRounds);
  await insertUser(db, { name, email, passwordHash, role: 'admin' });
  return 'created';
}

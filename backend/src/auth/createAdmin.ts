import bcrypt from 'bcryptjs';
import type { Config } from '../config.js';
import type { Queryable } from '../db/database.js';
import { validate } from '../shared/validation.js';
import { registerSchema } from './auth.schemas.js';
import { findUserByEmail, insertUser, setRole } from './user.repository.js';

/**
 * Creates an admin account, or promotes the user who already has this email.
 * Only reachable from the command line, for creating the first admin. After that, admins
 * can give other registered users access through the API.
 */
export async function createOrPromoteAdmin(
  db: Queryable,
  config: Config,
  input: unknown,
): Promise<'created' | 'promoted'> {
  const { name, email, password } = validate(registerSchema, input);
  const existing = await findUserByEmail(db, email);
  if (existing) {
    await setRole(db, existing.id, 'admin');
    return 'promoted';
  }
  const passwordHash = await bcrypt.hash(password, config.bcryptRounds);
  await insertUser(db, { name, email, passwordHash, role: 'admin' });
  return 'created';
}

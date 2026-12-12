import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import type pg from 'pg';
import type { Config } from '../config.js';
import { isUniqueViolation } from '../db/database.js';
import { conflict, unauthorized } from '../shared/errors.js';
import type { LoginInput, RegisterInput } from './auth.schemas.js';
import { findUserByEmail, insertUser, type User } from './user.repository.js';

export interface Session {
  token: string;
  user: User;
}

export class AuthService {
  constructor(
    private readonly pool: pg.Pool,
    private readonly config: Config,
  ) {}

  async register({ name, email, password }: RegisterInput): Promise<Session> {
    const passwordHash = await bcrypt.hash(password, this.config.bcryptRounds);
    try {
      const user = await insertUser(this.pool, { name, email, passwordHash, role: 'user' });
      return this.startSession(user);
    } catch (error) {
      if (isUniqueViolation(error, 'users_email_unique')) {
        throw conflict('EMAIL_TAKEN', 'An account with this email already exists.');
      }
      throw error;
    }
  }

  async login({ email, password }: LoginInput): Promise<Session> {
    const found = await findUserByEmail(this.pool, email);
    // One message for both failures, so login does not reveal which emails exist.
    if (!found || !(await bcrypt.compare(password, found.passwordHash))) {
      throw unauthorized('Incorrect email or password.');
    }
    const { passwordHash: _hidden, ...user } = found;
    return this.startSession(user);
  }

  private startSession(user: User): Session {
    const token = jwt.sign({}, this.config.jwtSecret, {
      subject: user.id,
      algorithm: 'HS256',
      expiresIn: this.config.jwtExpiresInSeconds,
    });
    return { token, user };
  }
}

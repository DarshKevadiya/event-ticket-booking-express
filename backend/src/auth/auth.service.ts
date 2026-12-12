import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import type pg from 'pg';
import type { Config } from '../config.js';
import { isUniqueViolation } from '../db/database.js';
import { conflict, unauthorized } from '../shared/errors.js';
import type { LoginInput, RegisterInput } from './auth.schemas.js';
import { findUserByEmail, findUserById, insertUser, type User } from './user.repository.js';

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

  /**
   * Resolves a token to its user. The user is read from the database each time, so a
   * deleted account or a changed role takes effect before the token expires.
   */
  async authenticate(token: string): Promise<User> {
    const userId = this.verifyToken(token);
    const user = userId && (await findUserById(this.pool, userId));
    if (!user) throw unauthorized('Your session is invalid or has expired. Please log in again.');
    return user;
  }

  private verifyToken(token: string): string | undefined {
    try {
      return jwt.verify(token, this.config.jwtSecret, { algorithms: ['HS256'] }).sub as string;
    } catch {
      return undefined;
    }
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

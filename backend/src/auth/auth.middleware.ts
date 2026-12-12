import type { Request, RequestHandler } from 'express';
import { forbidden, unauthorized } from '../shared/errors.js';
import type { AuthService } from './auth.service.js';
import type { User } from './user.repository.js';

declare global {
  namespace Express {
    interface Request {
      user?: User;
    }
  }
}

/** Requires a valid `Authorization: Bearer <token>` header and loads its user. */
export function requireAuth(auth: AuthService): RequestHandler {
  return async (req, _res, next) => {
    const [scheme, token] = (req.headers.authorization ?? '').split(' ');
    if (scheme !== 'Bearer' || !token) throw unauthorized('Please log in to continue.');
    req.user = await auth.authenticate(token);
    next();
  };
}

/** Must run after `requireAuth`. */
export const requireAdmin: RequestHandler = (req, _res, next) => {
  if (currentUser(req).role !== 'admin') throw forbidden('Only an admin can do this.');
  next();
};

export function currentUser(req: Request): User {
  if (!req.user) throw unauthorized('Please log in to continue.');
  return req.user;
}

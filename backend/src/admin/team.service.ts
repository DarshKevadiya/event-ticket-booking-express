import type pg from 'pg';
import {
  findAdmins,
  findUserByEmail,
  findUserById,
  lockAdmins,
  setRole,
  type User,
} from '../auth/user.repository.js';
import { withTransaction } from '../db/database.js';
import { conflict, forbidden, notFound } from '../shared/errors.js';

/** Gives and removes admin access. The account itself is never created or deleted here. */
export class TeamService {
  constructor(private readonly pool: pg.Pool) {}

  list(): Promise<User[]> {
    return findAdmins(this.pool);
  }

  async add(email: string): Promise<User> {
    const user = await findUserByEmail(this.pool, email);
    if (!user) throw notFound('No account uses this email. Ask them to register first.');
    if (user.role === 'admin') throw conflict('ALREADY_ADMIN', `${user.name} is already an admin.`);
    await setRole(this.pool, user.id, 'admin');
    return (await findUserById(this.pool, user.id))!;
  }

  /** Nobody can remove themselves, so at least one admin is always left. */
  async remove(actorId: string, adminId: string): Promise<void> {
    if (actorId === adminId) {
      throw conflict('CANNOT_REMOVE_SELF', 'You cannot remove your own admin access.');
    }
    await withTransaction(this.pool, async (tx) => {
      const admins = await lockAdmins(tx);
      const isAdmin = (id: string) => admins.some((admin) => admin.id === id);
      // The actor may have been removed by someone else while waiting for the lock.
      if (!isAdmin(actorId)) throw forbidden('Only an admin can do this.');
      if (!isAdmin(adminId)) throw notFound('Admin not found.');
      await setRole(tx, adminId, 'user');
    });
  }
}

import type { Queryable } from '../db/database.js';

export type Role = 'user' | 'admin';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface UserWithPassword extends User {
  passwordHash: string;
}

const USER_COLUMNS = 'id, name, email, role';

export async function insertUser(
  db: Queryable,
  user: Omit<UserWithPassword, 'id'>,
): Promise<User> {
  const { rows } = await db.query<User>(
    `INSERT INTO users (name, email, password_hash, role)
     VALUES ($1, $2, $3, $4)
     RETURNING ${USER_COLUMNS}`,
    [user.name, user.email, user.passwordHash, user.role],
  );
  return rows[0]!;
}

export async function findUserByEmail(
  db: Queryable,
  email: string,
): Promise<UserWithPassword | undefined> {
  const { rows } = await db.query<UserWithPassword>(
    `SELECT ${USER_COLUMNS}, password_hash AS "passwordHash" FROM users WHERE email = $1`,
    [email],
  );
  return rows[0];
}

export async function findUserById(db: Queryable, id: string): Promise<User | undefined> {
  const { rows } = await db.query<User>(`SELECT ${USER_COLUMNS} FROM users WHERE id = $1`, [id]);
  return rows[0];
}

export async function setRole(db: Queryable, id: string, role: Role): Promise<void> {
  await db.query('UPDATE users SET role = $2 WHERE id = $1', [id, role]);
}

export async function findAdmins(db: Queryable): Promise<User[]> {
  const { rows } = await db.query<User>(
    `SELECT ${USER_COLUMNS} FROM users WHERE role = 'admin' ORDER BY name, email`,
  );
  return rows;
}

/** Locks every admin until the transaction ends, so that changes to them take turns. */
export async function lockAdmins(db: Queryable): Promise<User[]> {
  const { rows } = await db.query<User>(
    `SELECT ${USER_COLUMNS} FROM users WHERE role = 'admin' ORDER BY id FOR UPDATE`,
  );
  return rows;
}

import bcrypt from 'bcryptjs';
import type pg from 'pg';
import { createOrPromoteAdmin } from '../auth/createAdmin.js';
import { findUserByEmail, insertUser } from '../auth/user.repository.js';
import type { Config } from '../config.js';
import { insertEvent } from '../events/event.repository.js';
import type { NewEvent } from '../events/event.schemas.js';

export const DEMO_ADMIN = { name: 'Demo Admin', email: 'admin@example.com', password: 'Admin@12345' };
export const DEMO_USER = { name: 'Demo User', email: 'user@example.com', password: 'User@12345' };

type DemoEvent = Omit<NewEvent, 'startsAt'> & { inDays: number; hourUtc: number };

const DEMO_EVENTS: DemoEvent[] = [
  { code: 'JAZZ-01', name: 'Midnight Jazz Sessions', venue: 'The Blue Room, Mumbai', category: 'concert', price: 799, seatsAvailable: 60, inDays: 3, hourUtc: 15 },
  { code: 'HOOP-07', name: 'City Hoops Final', venue: 'Kanteerava Indoor Stadium, Bengaluru', category: 'sports', price: 350, seatsAvailable: 1200, inDays: 6, hourUtc: 13 },
  { code: 'TDD-26', name: 'Test-Driven Days', venue: 'Convention Hall B, Pune', category: 'conference', price: 2499, seatsAvailable: 180, inDays: 10, hourUtc: 4 },
  { code: 'TEMPEST', name: 'The Tempest', venue: 'Prithvi Courtyard, Mumbai', category: 'theatre', price: 450, seatsAvailable: 4, inDays: 12, hourUtc: 14 },
  { code: 'INDIE-03', name: 'Indie Under the Stars', venue: 'Lakeside Lawns, Ahmedabad', category: 'concert', price: 1199, seatsAvailable: 0, inDays: 15, hourUtc: 13 },
  { code: 'DATA-11', name: 'Practical Data Summit', venue: 'Tech Park Auditorium, Hyderabad', category: 'conference', price: 3200, seatsAvailable: 250, inDays: 21, hourUtc: 4 },
  { code: 'RUN-10K', name: 'Sunrise 10K', venue: 'Riverfront, Ahmedabad', category: 'sports', price: 0, seatsAvailable: 2000, inDays: 28, hourUtc: 0 },
  { code: 'SHADOWS', name: 'A House of Shadows', venue: 'Ranga Mandira, Bengaluru', category: 'theatre', price: 600, seatsAvailable: 95, inDays: 34, hourUtc: 14 },
];

/** Adds demo accounts and events. Anything that already exists is left alone. */
export async function seedDemoData(pool: pg.Pool, config: Config, now: Date): Promise<void> {
  await createOrPromoteAdmin(pool, config, DEMO_ADMIN);
  if (!(await findUserByEmail(pool, DEMO_USER.email))) {
    const { name, email, password } = DEMO_USER;
    const passwordHash = await bcrypt.hash(password, config.bcryptRounds);
    await insertUser(pool, { name, email, passwordHash, role: 'user' });
  }

  const { rows } = await pool.query<{ code: string }>('SELECT code FROM events');
  const existingCodes = new Set(rows.map((row) => row.code));
  for (const { inDays, hourUtc, ...details } of DEMO_EVENTS) {
    if (existingCodes.has(details.code)) continue;
    const startsAt = new Date(now);
    startsAt.setUTCDate(startsAt.getUTCDate() + inDays);
    startsAt.setUTCHours(hourUtc, 30, 0, 0);
    await insertEvent(pool, { ...details, startsAt });
  }
}

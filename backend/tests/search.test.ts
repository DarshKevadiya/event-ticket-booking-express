import { beforeEach, describe, expect, it } from 'vitest';
import { createEvent } from './support/events.js';
import { setupTestApp } from './support/testApp.js';
import { registerAdmin, registerUser, type TestUser } from './support/users.js';

const { api, pool, setNow } = setupTestApp();
let user: TestUser;

beforeEach(async () => {
  await pool.query('TRUNCATE events CASCADE');
  const admin = await registerAdmin(api, pool);
  user = await registerUser(api);
  await createEvent(api, admin, {
    code: 'ROCK',
    name: 'Monsoon Rock Night',
    venue: 'Riverside Arena',
    category: 'concert',
    startsAt: '2030-07-01T18:00:00.000Z',
    price: 500,
  });
  await createEvent(api, admin, {
    code: 'CONF',
    name: 'Clean Code Summit',
    venue: 'City Hall',
    category: 'conference',
    startsAt: '2030-07-10T09:00:00.000Z',
    price: 1500,
  });
  await createEvent(api, admin, {
    code: 'PLAY',
    name: 'Hamlet 100% Live',
    venue: 'Riverside Theatre',
    category: 'theatre',
    startsAt: '2030-07-20T19:30:00.000Z',
    price: 300,
  });
});

async function search(query: Record<string, string>): Promise<string[]> {
  const res = await api.get('/api/events/search').query(query).set(user.auth);
  expect(res.status).toBe(200);
  return res.body.events.map((event: { code: string }) => event.code);
}

const CONF_START = '2030-07-10T09:00:00Z';
const filterCases: [string, Record<string, string>, string[]][] = [
  ['no filters', {}, ['ROCK', 'CONF', 'PLAY']],
  ['part of the name, any case', { name: 'rock n' }, ['ROCK']],
  ['part of the venue', { venue: 'riverside' }, ['ROCK', 'PLAY']],
  ['category', { category: 'conference' }, ['CONF']],
  ['earliest date', { dateFrom: '2030-07-10' }, ['CONF', 'PLAY']],
  ['latest date, including that whole day', { dateTo: '2030-07-10' }, ['ROCK', 'CONF']],
  ['exact instants', { dateFrom: CONF_START, dateTo: CONF_START }, ['CONF']],
  ['inclusive price range', { minPrice: '300', maxPrice: '500' }, ['ROCK', 'PLAY']],
  ['several filters together', { venue: 'riverside', maxPrice: '400' }, ['PLAY']],
  [
    'blank filters, as sent by an empty form',
    { name: '', category: '', minPrice: '' },
    ['ROCK', 'CONF', 'PLAY'],
  ],
  ['no match', { name: 'opera' }, []],
];

describe('GET /api/events/search', () => {
  it.each(filterCases)('filters by %s', async (_label, query, expected) => {
    expect(await search(query)).toEqual(expected);
  });

  it('treats % and _ as ordinary characters', async () => {
    expect(await search({ name: '0%' })).toEqual(['PLAY']);
    expect(await search({ name: '_' })).toEqual([]);
  });

  it('never returns events that have started', async () => {
    setNow(new Date('2030-07-15T00:00:00Z'));
    expect(await search({})).toEqual(['PLAY']);
  });

  it.each([
    ['category', { category: 'wedding' }],
    ['dateFrom', { dateFrom: 'soon' }],
    ['dateFrom', { dateFrom: '2030-02-31' }],
    ['minPrice', { minPrice: 'cheap' }],
    ['maxPrice', { maxPrice: '-1' }],
    ['dateTo', { dateFrom: '2030-07-10', dateTo: '2030-07-01' }],
    ['maxPrice', { minPrice: '500', maxPrice: '100' }],
  ])('rejects a bad %s: %j', async (field, query) => {
    const res = await api.get('/api/events/search').query(query).set(user.auth);
    expect(res.status).toBe(400);
    expect(res.body.error.fields).toHaveProperty(field);
  });

  it('requires login', async () => {
    expect((await api.get('/api/events/search')).status).toBe(401);
  });
});

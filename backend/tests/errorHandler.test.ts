import express from 'express';
import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { errorHandler } from '../src/shared/errorHandler.js';

const app = express();
app.use(express.json({ limit: '1kb' }));
app.post('/crash', () => {
  throw new Error('connection string with a secret');
});
app.use(errorHandler);

describe('errorHandler', () => {
  afterEach(() => vi.restoreAllMocks());

  it('hides the details of unexpected errors but logs them', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = await request(app).post('/crash').send({});
    expect(res.status).toBe(500);
    expect(res.body.error.code).toBe('INTERNAL_ERROR');
    expect(JSON.stringify(res.body)).not.toContain('secret');
    expect(log).toHaveBeenCalledOnce();
  });

  it('reports an oversized body as the client error it is', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = await request(app).post('/crash').send({ text: 'x'.repeat(2000) });
    expect(res.status).toBe(413);
    expect(res.body.error.code).toBe('BAD_REQUEST');
  });
});

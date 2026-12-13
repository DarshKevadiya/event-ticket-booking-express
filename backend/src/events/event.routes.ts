import { Router } from 'express';
import { requireAdmin } from '../auth/auth.middleware.js';
import { parseId, validate } from '../shared/validation.js';
import { addSeatsSchema, createEventSchema, updateEventSchema } from './event.schemas.js';
import type { EventService } from './event.service.js';
import { searchEventsSchema } from './search.schemas.js';

export function eventRoutes(events: EventService): Router {
  const router = Router();

  router.get('/', async (_req, res) => {
    res.json({ events: await events.listUpcoming() });
  });

  router.get('/search', async (req, res) => {
    res.json({ events: await events.listUpcoming(validate(searchEventsSchema, req.query)) });
  });

  router.post('/', requireAdmin, async (req, res) => {
    const event = await events.create(validate(createEventSchema, req.body));
    res.status(201).json({ event });
  });

  router.put('/:id', requireAdmin, async (req, res) => {
    const id = parseId(req.params.id, 'Event');
    res.json({ event: await events.update(id, validate(updateEventSchema, req.body)) });
  });

  router.delete('/:id', requireAdmin, async (req, res) => {
    await events.remove(parseId(req.params.id, 'Event'));
    res.status(204).end();
  });

  router.post('/:id/cancel', requireAdmin, async (req, res) => {
    res.json(await events.cancel(parseId(req.params.id, 'Event')));
  });

  router.post('/:id/add-seats', requireAdmin, async (req, res) => {
    const id = parseId(req.params.id, 'Event');
    const { seats } = validate(addSeatsSchema, req.body);
    res.json({ event: await events.addSeats(id, seats) });
  });

  return router;
}

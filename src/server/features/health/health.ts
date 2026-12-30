import { Hono } from 'hono';

export const health = new Hono();

health.get('/', (c) => {
  c.header('Cache-Control', 'no-store');
  return c.json({ status: 'ok' });
});

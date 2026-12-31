import { Hono } from 'hono';
import type { Env } from '../../env';

async function databaseWorks(database: D1Database) {
  try {
    return (await database.prepare('SELECT id FROM deployment_check').first()) !== null;
  } catch {
    return false;
  }
}

// Served at /api/health for the page, and at /api/smoke for the check after a deployment. They are
// separate addresses because in PROD the automated check can reach only /api/smoke.
export const health = new Hono<{ Bindings: Env }>();

health.get('/', async (c) => {
  const working = await databaseWorks(c.env.DB);
  c.header('Cache-Control', 'no-store');
  return c.json(
    {
      status: working ? 'ok' : 'error',
      database: working ? 'ok' : 'unavailable',
      environment: c.env.APP_ENV,
      version: c.env.APP_VERSION,
      commit: c.env.APP_COMMIT,
    },
    working ? 200 : 503,
  );
});
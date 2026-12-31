import { Hono } from 'hono';
import type { Env } from '../../env';
import { loginSettingsWork } from '../user/login';

async function databaseWorks(database: D1Database) {
  try {
    return (await database.prepare('SELECT id FROM deployment_check').first()) !== null;
  } catch {
    return false;
  }
}

async function running(env: Env) {
  const working = await databaseWorks(env.DB);
  return {
    status: working ? 'ok' : 'error',
    database: working ? 'ok' : 'unavailable',
    environment: env.APP_ENV,
    version: env.APP_VERSION,
    commit: env.APP_COMMIT,
  };
}

// Served at /api/health, for the page of someone who has logged in.
export const health = new Hono<{ Bindings: Env }>();

health.get('/', async (c) => {
  const body = await running(c.env);
  c.header('Cache-Control', 'no-store');
  return c.json(body, body.status === 'ok' ? 200 : 503);
});

// Served at /api/smoke, for the check after a deployment. It asks for no user, because in PROD the
// automated check can reach only this address and is never a user there.
export const smoke = new Hono<{ Bindings: Env }>();

smoke.get('/', async (c) => {
  const body = await running(c.env);
  const login = await loginSettingsWork(c.env);
  const ok = body.status === 'ok' && login;
  c.header('Cache-Control', 'no-store');
  return c.json(
    { ...body, status: ok ? 'ok' : 'error', login: login ? 'ok' : 'unavailable' },
    ok ? 200 : 503,
  );
});
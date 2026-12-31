import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Env } from '../../env';
import app from '../../index';
import { testDatabase } from '../../test-database';

function environment(changes: Partial<Env> = {}): Env {
  return {
    DB: testDatabase().d1,
    APP_ENV: 'local',
    APP_VERSION: 'v1.2.3',
    APP_COMMIT: 'abc1234',
    ACCESS_TEAM_DOMAIN: '',
    ACCESS_AUD: '',
    ...changes,
  };
}

const running = {
  status: 'ok',
  database: 'ok',
  environment: 'local',
  version: 'v1.2.3',
  commit: 'abc1234',
};

// A deployment, with the settings it needs to check a login.
const deployed = {
  APP_ENV: 'prod',
  ACCESS_TEAM_DOMAIN: 'https://example-team.cloudflareaccess.com',
  ACCESS_AUD: 'audience',
};

// A database whose row for the check is missing, or cannot be read.
function broken(row: () => Promise<unknown>) {
  return { prepare: () => ({ first: row }) } as unknown as D1Database;
}

afterEach(() => vi.unstubAllGlobals());

describe('health', () => {
  it('reports what is running', async () => {
    const response = await app.request('/api/health', {}, environment());

    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(await response.json()).toEqual(running);
  });

  it.each([
    ['the migration has not run', async () => Promise.reject(new Error('no such table'))],
    ['its row is missing', async () => null],
  ])('reports an error when %s', async (_, row) => {
    const response = await app.request('/api/smoke', {}, environment({ DB: broken(row) }));

    expect(response.status).toBe(503);
    expect(await response.json()).toMatchObject({ status: 'error', database: 'unavailable' });
  });

  it('answers unknown API addresses with 404 once signed in', async () => {
    const response = await app.request('/api/does-not-exist', {}, environment());

    expect(response.status).toBe(404);
  });
});

describe('the smoke check', () => {
  it('needs no user, and says that login can be checked', async () => {
    vi.stubGlobal('fetch', async () => Response.json({ keys: [{ kid: 'one' }] }));

    const response = await app.request('/api/smoke', {}, environment(deployed));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ...running, environment: 'prod', login: 'ok' });
  });

  it.each([
    ['its settings are missing', { ACCESS_AUD: '' }, Response.json({ keys: [{}] })],
    ["Cloudflare's keys cannot be read", {}, new Response('no', { status: 404 })],
    ['there are no keys', {}, Response.json({ keys: [] })],
  ])('reports an error when %s', async (_, changes, answer) => {
    vi.stubGlobal('fetch', async () => answer);

    const response = await app.request('/api/smoke', {}, environment({ ...deployed, ...changes }));

    expect(response.status).toBe(503);
    expect(await response.json()).toMatchObject({ status: 'error', login: 'unavailable' });
  });
});
import { describe, expect, it } from 'vitest';
import type { Env } from '../../env';
import app from '../../index';

function environment(row: () => Promise<unknown>): Env {
  return {
    DB: { prepare: () => ({ first: row }) } as unknown as D1Database,
    APP_ENV: 'uat',
    APP_VERSION: 'v1.2.3',
    APP_COMMIT: 'abc1234',
  };
}

const working = environment(async () => ({ id: 1 }));

describe('API', () => {
  it.each(['/api/health', '/api/smoke'])('reports what is running at %s', async (path) => {
    const response = await app.request(path, {}, working);

    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(await response.json()).toEqual({
      status: 'ok',
      database: 'ok',
      environment: 'uat',
      version: 'v1.2.3',
      commit: 'abc1234',
    });
  });

  it.each([
    ['the migration has not run', async () => Promise.reject(new Error('no such table'))],
    ['its row is missing', async () => null],
  ])('reports an error when %s', async (_, row) => {
    const response = await app.request('/api/smoke', {}, environment(row));

    expect(response.status).toBe(503);
    expect(await response.json()).toMatchObject({ status: 'error', database: 'unavailable' });
  });

  it('answers unknown API addresses with 404', async () => {
    const response = await app.request('/api/does-not-exist', {}, working);

    expect(response.status).toBe(404);
  });
});
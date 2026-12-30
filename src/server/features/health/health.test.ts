import { describe, expect, it } from 'vitest';
import app from '../../index';

describe('API', () => {
  it('reports that it is healthy', async () => {
    const response = await app.request('/api/health');

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: 'ok' });
  });

  it('answers unknown API addresses with 404', async () => {
    const response = await app.request('/api/does-not-exist');

    expect(response.status).toBe(404);
  });
});

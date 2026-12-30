// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HealthStatus } from './HealthStatus';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function serverAnswers(response: Response) {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response));
}

describe('HealthStatus', () => {
  it('shows that the server is OK', async () => {
    serverAnswers(Response.json({ status: 'ok' }));
    render(<HealthStatus />);

    expect(await screen.findByText('Server: OK')).toBeDefined();
  });

  it('shows that the server is unavailable when it fails', async () => {
    serverAnswers(new Response('error', { status: 500 }));
    render(<HealthStatus />);

    expect(await screen.findByText('Server: unavailable')).toBeDefined();
  });
});

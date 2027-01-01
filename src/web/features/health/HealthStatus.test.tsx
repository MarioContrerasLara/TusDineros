// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../language/LanguageProvider';
import { HealthProvider } from './HealthProvider';
import { HealthStatus } from './HealthStatus';

beforeEach(() => localStorage.setItem('language', 'en'));

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
});

const dev = { environment: 'dev', version: 'v1.2.3' };

function showWhen(response: Promise<Response>) {
  vi.stubGlobal('fetch', vi.fn().mockReturnValue(response));
  render(
    <LanguageProvider>
      <HealthProvider>
        <HealthStatus />
      </HealthProvider>
    </LanguageProvider>,
  );
}

describe('HealthStatus', () => {
  it('shows that the server is OK, and which version runs where', async () => {
    showWhen(Promise.resolve(Response.json({ status: 'ok', database: 'ok', ...dev })));

    const shown = 'Version v1.2.3 · Environment DEV · Server and database OK';
    expect(await screen.findByText(shown)).toBeDefined();
  });

  it('still shows what is running when only the database fails', async () => {
    const body = { status: 'error', database: 'unavailable', ...dev };
    showWhen(Promise.resolve(Response.json(body, { status: 503 })));

    const shown = 'Version v1.2.3 · Environment DEV · Server OK, but the database does not answer';
    expect(await screen.findByText(shown)).toBeDefined();
  });

  it.each([
    ['fails', () => Promise.resolve(new Response('error', { status: 500 }))],
    ['cannot be reached', () => Promise.reject(new Error('no connection'))],
    ['asks to sign in', () => Promise.resolve(Response.json({ error: 'x' }, { status: 401 }))],
  ])('shows that the server does not answer when it %s', async (_, answer) => {
    showWhen(answer());

    expect(await screen.findByText('The server does not answer')).toBeDefined();
  });

  it('says that it is checking, and writes it in Spanish', () => {
    localStorage.setItem('language', 'es');
    showWhen(new Promise(() => {}));

    expect(screen.getByText('Comprobando el servidor…')).toBeDefined();
  });
});
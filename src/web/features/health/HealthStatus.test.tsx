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

// The value next to a name: what a screen reader says after it.
const valueOf = async (name: string) =>
  (await screen.findByText(name, { selector: 'dt' })).nextElementSibling?.textContent;

describe('HealthStatus', () => {
  it('shows that the server is OK, and which version runs where', async () => {
    showWhen(Promise.resolve(Response.json({ status: 'ok', database: 'ok', ...dev })));

    expect(await valueOf('Environment')).toBe('DEV');
    expect(await valueOf('Version')).toBe('v1.2.3');
    expect(await valueOf('Server')).toBe('Working');
    expect(await valueOf('Database')).toBe('Working');
  });

  it('still shows what is running when only the database fails', async () => {
    const body = { status: 'error', database: 'unavailable', ...dev };
    showWhen(Promise.resolve(Response.json(body, { status: 503 })));

    expect(await valueOf('Version')).toBe('v1.2.3');
    expect(await valueOf('Server')).toBe('Working');
    expect(await valueOf('Database')).toBe('Not answering');
  });

  it.each([
    ['fails', () => Promise.resolve(new Response('error', { status: 500 }))],
    ['cannot be reached', () => Promise.reject(new Error('no connection'))],
    ['asks to sign in', () => Promise.resolve(Response.json({ error: 'x' }, { status: 401 }))],
  ])('shows that the server does not answer when it %s', async (_, answer) => {
    showWhen(answer());

    expect(await screen.findByText('Not answering')).toBeDefined();
    expect(await valueOf('Server')).toBe('Not answering');
    expect(screen.queryByText('Database')).toBeNull();
  });

  it('says that it is checking, and writes it in Spanish', async () => {
    localStorage.setItem('language', 'es');
    showWhen(new Promise(() => {}));

    expect(await valueOf('Servidor')).toBe('Comprobando…');
  });
});
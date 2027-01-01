// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../language/LanguageProvider';
import { CurrentUser } from './CurrentUser';

beforeEach(() => localStorage.setItem('language', 'en'));

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
});

function showWhen(response: Response) {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response));
  render(
    <LanguageProvider>
      <CurrentUser />
    </LanguageProvider>,
  );
}

describe('CurrentUser', () => {
  it('shows who is signed in, with a way to log out', async () => {
    showWhen(Response.json({ login: 'person@example.com' }));

    expect(await screen.findByText(/person@example\.com/)).toBeDefined();
    expect(screen.getByRole('heading', { name: 'Signed in as' })).toBeDefined();
    const logout = screen.getByRole('link', { name: 'Log out' });
    expect(logout.getAttribute('href')).toBe('/cdn-cgi/access/logout');
  });

  it('asks to sign in again when the server does not know who this is', async () => {
    showWhen(new Response('{}', { status: 401 }));

    expect(await screen.findByRole('heading', { name: 'Not signed in' })).toBeDefined();
  });
});
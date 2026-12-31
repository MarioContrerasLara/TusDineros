// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CurrentUser } from './CurrentUser';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function serverAnswers(response: Response) {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response));
}

describe('CurrentUser', () => {
  it('shows who is signed in, with a way to log out', async () => {
    serverAnswers(Response.json({ login: 'person@example.com' }));
    render(<CurrentUser />);

    expect(await screen.findByText(/Signed in as person@example\.com/)).toBeDefined();
    const logout = screen.getByRole('link', { name: 'Log out' });
    expect(logout.getAttribute('href')).toBe('/cdn-cgi/access/logout');
  });

  it('asks to sign in again when the server does not know who this is', async () => {
    serverAnswers(new Response('{}', { status: 401 }));
    render(<CurrentUser />);

    expect(await screen.findByText(/Not signed in/)).toBeDefined();
  });
});
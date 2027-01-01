// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { routes } from './App';

const holdings = vi.hoisted(() => ({ broken: false }));
vi.mock('./features/holdings/HoldingsPage', () => ({
  HoldingsPage: () => {
    if (holdings.broken) throw new Error('invented failure');
    return null;
  },
}));

beforeEach(() => {
  localStorage.setItem('language', 'en');
  // The browser has it, jsdom does not.
  vi.stubGlobal('scrollTo', () => {});
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  holdings.broken = false;
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

// Opens an address of the app in an environment. Without one, the server does not answer.
function open(address: string, environment?: string) {
  vi.stubGlobal('fetch', async (path: string) => {
    if (!environment) throw new Error('no answer');
    if (path === '/api/me') return Response.json({ login: 'person@example.com' });
    return Response.json({ status: 'ok', database: 'ok', environment, version: 'v1.2.3' });
  });
  render(<RouterProvider router={createMemoryRouter(routes, { initialEntries: [address] })} />);
}

const title = (name: string) => screen.findByRole('heading', { level: 1, name });
const buildingBlocks = '/settings/building-blocks';

describe('Building blocks', () => {
  it.each(['local', 'dev', 'uat'])('can be opened from Settings in %s', async (environment) => {
    open('/settings', environment);

    (await screen.findByRole('link', { name: /Building blocks/ })).click();

    expect(await title('Building blocks')).toBeDefined();
    expect(screen.getByRole('button', { name: 'Save' })).toBeDefined();
  });

  it('does not exist in PROD', async () => {
    open(buildingBlocks, 'prod');

    expect(await title('Page not found')).toBeDefined();
    expect(screen.queryByText('Save')).toBeNull();
  });

  it('has no link in PROD', async () => {
    open('/settings', 'prod');

    expect(await screen.findByText('v1.2.3')).toBeDefined();
    expect(screen.queryByRole('link', { name: /Building blocks/ })).toBeNull();
  });

  it('stays closed while the environment is unknown', async () => {
    open(buildingBlocks);

    expect(await title('Page not found')).toBeDefined();
  });
});

describe('the name of the environment', () => {
  it('is always visible outside PROD', async () => {
    open('/accounts', 'dev');

    // Next to the menu on a computer, and next to the title on a phone.
    for (const place of ['banner', 'main']) {
      expect(await within(screen.getByRole(place)).findByText('DEV')).toBeDefined();
    }
  });

  it('is not shown in PROD', async () => {
    open('/settings', 'prod');

    // Only in the list of Settings.
    expect(await screen.findAllByText('PROD')).toHaveLength(1);
    expect(within(screen.getByRole('banner')).queryByText(/prod|environment/i)).toBeNull();
  });

  it('is said to be unknown when the server does not answer', async () => {
    open('/');

    expect(await screen.findAllByText('Unknown environment')).toHaveLength(2);
    expect(await title('Overview')).toBeDefined();
  });
});

describe('a page that fails', () => {
  it('says so, and the menu still works', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    holdings.broken = true;
    open('/holdings', 'dev');

    expect(await title('Something went wrong')).toBeDefined();
    screen.getByRole('link', { name: 'Accounts' }).click();

    expect(await title('Accounts')).toBeDefined();
  });
});
// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { routes } from '../../App';
import type { Account, Institution } from './api';

const account = (id: string, given: Partial<Account> = {}): Account => ({
  ...{ id, type: 'cash', name: null, lastFour: null, cashAccountId: null, closedAt: null },
  ...given,
});
const bank = (name: string, accounts: Account[], listed: string | null = null): Institution => ({
  ...{ id: name, listed, name, accounts },
});

// What the server knows, and what it was asked to do.
let institutions: Institution[] | 'failing';
let refusal: string | undefined;
let asked: { method: string; path: string; body: unknown }[];

beforeEach(() => {
  localStorage.setItem('language', 'en');
  refusal = undefined;
  asked = [];
  vi.stubGlobal('scrollTo', () => {});
  vi.stubGlobal('fetch', async (path: string, { method = 'GET', body }: RequestInit = {}) => {
    if (!path.startsWith('/api/accounts')) return Response.json({});
    if (method === 'GET') {
      return institutions === 'failing'
        ? new Response('', { status: 500 })
        : Response.json({ institutions });
    }
    asked.push({ method, path, body: body && JSON.parse(String(body)) });
    return refusal
      ? Response.json({ error: refusal }, { status: 409 })
      : new Response(null, { status: 204 });
  });
});
afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
});

function open(address: string) {
  const router = createMemoryRouter(routes, { initialEntries: [address] });
  render(<RouterProvider router={router} />);
  return router;
}
const title = (name: string) => screen.findByRole('heading', { level: 1, name });
const main = () => within(screen.getByRole('main'));
const press = (name: string) => fireEvent.click(main().getByRole('button', { name }));

describe('the list', () => {
  it('is sorted, describes each account, and ends with the closed ones', async () => {
    institutions = [
      bank('Village bank', [account('1', { type: 'savings', name: 'Holidays', lastFour: '7315' })]),
      bank('Broker A', [
        account('2', { lastFour: '4822' }),
        account('3', { type: 'investments', name: 'Funds', cashAccountId: '2' }),
        account('4', { type: 'investments', cashAccountId: '2' }),
        account('5', { name: 'Old', closedAt: '2026-11-03T10:00:00Z' }),
      ]),
      bank('Bank C', [account('6', { closedAt: '2026-12-01T10:00:00Z' })]),
    ];
    open('/accounts');

    await screen.findByText('Broker A');
    const sections = main()
      .getAllByRole('heading', { level: 2 })
      .map((heading) => [
        heading.textContent,
        ...within(heading.parentElement!)
          .getAllByRole('link')
          .map((link) => [...link.querySelectorAll('span > span')].map((s) => s.textContent)),
      ]);

    expect(sections).toEqual([
      ['Broker A', ['Investments'], ['Funds', 'Investments'], ['Cash', 'Ending in 4822']],
      ['Village bank', ['Holidays', 'Savings, ending in 7315']],
      ['Closed', ['Cash', 'Bank C, closed 1 Dec 2026'], ['Old', 'Broker A, closed 3 Nov 2026']],
    ]);
  });

  it('calls accounts without a name by their type, in the language of the page', async () => {
    localStorage.setItem('language', 'es');
    institutions = [
      bank('Broker A', [
        account('1', { lastFour: '4822' }),
        account('2', { type: 'investments', name: 'Fondos', lastFour: '1088', cashAccountId: '1' }),
        account('3', { type: 'investments', cashAccountId: '1' }),
        account('4', { type: 'savings', closedAt: '2026-11-03T10:00:00Z' }),
      ]),
    ];
    open('/accounts');

    await title('Cuentas');
    await screen.findByText('Broker A');
    for (const text of [
      ...['Inversiones', 'Inversiones, termina en 1088', 'Efectivo', 'Termina en 4822'],
      ...['Cerradas', 'Ahorro', 'Broker A, cerrada el 3 nov 2026'],
    ]) {
      expect(main().getByText(text)).toBeDefined();
    }
  });

  it('says when it could not be loaded, and tries again', async () => {
    institutions = 'failing';
    open('/accounts');
    expect(await screen.findByText('Your accounts could not be loaded.')).toBeDefined();
    expect(screen.queryByText('No accounts yet')).toBeNull();

    institutions = [bank('Broker A', [account('1')])];
    press('Try again');

    expect(await screen.findByText('Broker A')).toBeDefined();
  });

  it.each(['/', '/holdings', '/transactions', '/accounts'])(
    'without accounts, %s offers to add the first one',
    async (address) => {
      institutions = [];
      open(address);

      const link = await screen.findByRole('link', { name: 'Add account' });
      expect(link.getAttribute('href')).toBe('/accounts/new');
    },
  );
});

describe('adding', () => {
  const choose = (label: string, value: string) =>
    fireEvent.change(main().getByLabelText(label), { target: { value } });

  it('sends only the last four characters, and returns to the list', async () => {
    institutions = [];
    const router = open('/accounts/new');
    await main().findByLabelText('Bank or broker');
    choose('Bank or broker', 'listed/openbank');
    fireEvent.click(main().getByRole('button', { name: 'Savings' }));
    expect(main().queryByLabelText('Pays from')).toBeNull();
    choose('Last 4 characters of the number (optional)', 'ES00 0000 0000 0000 0000 4821');

    press('Add account');

    expect(await title('Accounts')).toBeDefined();
    expect(router.state.location.pathname).toBe('/accounts');
    expect(asked).toEqual([
      {
        ...{ method: 'POST', path: '/api/accounts' },
        body: {
          ...{ institution: { listed: 'openbank' }, type: 'savings', name: '', lastFour: '4821' },
          cashAccountId: null,
        },
      },
    ]);
  });

  it('proposes the cash account that is already there, and allows a new one', async () => {
    const cash = [account('1', { lastFour: '4822' }), account('2', { closedAt: '2026-11-03' })];
    institutions = [bank('Broker A', cash), bank('Bank C', [account('3')])];
    open('/accounts/new');
    await main().findByLabelText('Bank or broker');
    const options = () =>
      [...main().getByLabelText<HTMLSelectElement>('Pays from').options].map((o) => o.text);
    expect(options()).toEqual(['A new cash account']);

    choose('Bank or broker', 'mine/Broker A');
    expect(options()).toEqual(['Cash, ending in 4822', 'A new cash account']);
    press('Add account');
    await title('Accounts');

    expect(asked[0]?.body).toMatchObject({
      ...{ institution: { id: 'Broker A' }, type: 'investments', cashAccountId: '1' },
    });
  });

  it('says what is missing, goes to the first field, and sends nothing', async () => {
    institutions = [];
    open('/accounts/new');
    await main().findByLabelText('Bank or broker');
    press('Add account');
    expect(await screen.findByText('Choose a bank or broker.')).toBeDefined();
    expect(document.activeElement).toBe(main().getByLabelText('Bank or broker'));

    choose('Bank or broker', 'another');
    choose('Last 4 characters of the number (optional)', '21');
    press('Add account');

    expect(await screen.findByText('Write its name.')).toBeDefined();
    expect(screen.getByText('Write all 4, or none.')).toBeDefined();
    expect(document.activeElement).toBe(main().getByLabelText('Name of the bank or broker'));
    expect(asked).toEqual([]);
  });

  it.each([
    ['looks_the_same', /already have an open account like this/],
    ['cash_looks_the_same', /already have a cash account at this bank/],
    ['cash_not_available', /no longer available/],
    ['something_new', 'It was not saved. Try again.'],
  ])('explains "%s", and keeps what was typed', async (reason, text) => {
    institutions = [];
    refusal = reason;
    open('/accounts/new');
    await main().findByLabelText('Bank or broker');
    choose('Bank or broker', 'listed/openbank');
    choose('Name (optional)', 'Holidays');

    press('Add account');

    expect(await screen.findByText(text)).toBeDefined();
    expect(main().getByLabelText<HTMLInputElement>('Name (optional)').value).toBe('Holidays');
  });
});

describe('one account', () => {
  const broker = () =>
    bank('Broker A', [
      account('1', { lastFour: '4822' }),
      account('2', { type: 'investments', name: 'Funds', cashAccountId: '1' }),
      account('3', { type: 'investments', cashAccountId: '1', closedAt: '2026-11-03T10:00:00Z' }),
    ]);

  it('names the accounts that stop its cash account from closing', async () => {
    institutions = [broker()];
    refusal = 'cash_in_use';
    open('/accounts/1');
    await title('Cash');

    press('Close account');

    expect(
      await screen.findByText('These accounts pay from it: Funds. Close them first.'),
    ).toBeDefined();
    expect(asked).toMatchObject([{ method: 'POST', path: '/api/accounts/1/close' }]);
  });

  it('lets the name of an own bank change, but not that of a listed one', async () => {
    institutions = [broker(), bank('Openbank', [account('9')], 'openbank')];
    open('/accounts/9');
    await title('Cash');
    expect(main().queryByLabelText('Name of the bank or broker')).toBeNull();
    expect(main().getByText('Openbank')).toBeDefined();
    cleanup();

    open('/accounts/2');
    await title('Funds');
    fireEvent.change(main().getByLabelText('Name of the bank or broker'), {
      target: { value: 'Broker Z' },
    });
    press('Save');
    await title('Accounts');

    expect(asked).toEqual([
      {
        ...{ method: 'PATCH', path: '/api/accounts/2' },
        body: { name: 'Funds', lastFour: '', institution: 'Broker Z' },
      },
    ]);
  });

  it('can be reopened when it is closed', async () => {
    institutions = [broker()];
    open('/accounts/3');
    await title('Investments');
    expect(main().getByText('3 Nov 2026')).toBeDefined();
    expect(main().queryByRole('button', { name: 'Close account' })).toBeNull();

    press('Reopen account');

    await title('Accounts');
    expect(asked).toMatchObject([{ method: 'POST', path: '/api/accounts/3/reopen' }]);
  });

  it('that does not exist shows the page for unknown addresses', async () => {
    institutions = [broker()];
    open('/accounts/missing');

    expect(await title('Page not found')).toBeDefined();
  });
});
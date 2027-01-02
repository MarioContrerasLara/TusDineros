import type { AccountType } from '../../../domain/accounts';

export type Account = {
  id: string;
  type: AccountType;
  name: string | null;
  lastFour: string | null;
  cashAccountId: string | null;
  closedAt: string | null;
};
// A broker or bank, with the accounts that the user has there.
export type Institution = {
  id: string;
  // Its ID in the list of well-known ones, or null for one that the user added.
  listed: string | null;
  name: string;
  accounts: Account[];
};

const patience = 10_000;

export async function loadInstitutions(): Promise<Institution[] | 'failed'> {
  try {
    const response = await fetch('/api/accounts', { signal: AbortSignal.timeout(patience) });
    if (!response.ok) return 'failed';
    const { institutions } = (await response.json()) as { institutions?: unknown };
    return Array.isArray(institutions) ? (institutions as Institution[]) : 'failed';
  } catch {
    // Once the login has expired, Access redirects elsewhere and the request fails.
    return 'failed';
  }
}

export type NewAccount = {
  institution: { id: string } | { listed: string } | { name: string };
  type: AccountType;
  name: string;
  lastFour: string;
  cashAccountId: string | null;
};
export type Changes = { name: string; lastFour: string; institution?: string };

// "done", or the reason of the server for not doing it. Without an answer there is no reason.
export type Result = 'done' | { reason?: string };

async function send(method: string, path: string, body?: object): Promise<Result> {
  try {
    const response = await fetch(`/api/accounts${path}`, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: body && JSON.stringify(body),
      signal: AbortSignal.timeout(patience),
    });
    if (response.ok) return 'done';
    const { error } = (await response.json()) as { error?: unknown };
    return typeof error === 'string' ? { reason: error } : {};
  } catch {
    return {};
  }
}

export const addAccount = (account: NewAccount) => send('POST', '', account);
export const changeAccount = (id: string, changes: Changes) => send('PATCH', `/${id}`, changes);
export const closeAccount = (id: string) => send('POST', `/${id}/close`);
export const reopenAccount = (id: string) => send('POST', `/${id}/reopen`);
export const deleteAccount = (id: string) => send('DELETE', `/${id}`);
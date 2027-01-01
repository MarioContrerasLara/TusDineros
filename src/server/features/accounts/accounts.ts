import { Hono, type Context } from 'hono';
import { dataKey } from '../../data-key';
import type { SignedIn } from '../user/require-user';
import { changesOf, newAccount } from './input';
import { Refused } from './refused';
import { accountsOf } from './store';

export const accounts = new Hono<SignedIn>();

const mine = async (c: Context<SignedIn>) =>
  accountsOf(c.env.DB, await dataKey(c.env), c.get('user').id);
const body = (c: Context<SignedIn>): Promise<unknown> => c.req.json().catch(() => undefined);

accounts.get('/', async (c) => {
  c.header('Cache-Control', 'no-store');
  return c.json({ institutions: await (await mine(c)).list() });
});

accounts.post('/', async (c) => {
  const id = await (await mine(c)).add(newAccount(await body(c)));
  return c.json({ id }, 201);
});

accounts.patch('/:id', async (c) => {
  await (await mine(c)).change(c.req.param('id'), changesOf(await body(c)));
  return c.body(null, 204);
});

accounts.post('/:id/close', async (c) => {
  await (await mine(c)).close(c.req.param('id'));
  return c.body(null, 204);
});

accounts.post('/:id/reopen', async (c) => {
  await (await mine(c)).reopen(c.req.param('id'));
  return c.body(null, 204);
});

accounts.delete('/:id', async (c) => {
  await (await mine(c)).remove(c.req.param('id'));
  return c.body(null, 204);
});

accounts.onError((error, c) => {
  if (error instanceof Refused) return c.json({ error: error.reason }, error.status);
  throw error;
});
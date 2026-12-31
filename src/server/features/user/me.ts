import { Hono } from 'hono';
import type { SignedIn } from './require-user';

export const me = new Hono<SignedIn>();

me.get('/', (c) => {
  c.header('Cache-Control', 'no-store');
  return c.json(c.get('user'));
});
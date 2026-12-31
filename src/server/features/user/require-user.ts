import { createMiddleware } from 'hono/factory';
import type { Env } from '../../env';
import { loginOf } from './login';
import { findOrCreateUser, type User } from './users';

// What a request carries once it has passed requireUser. Private data is filtered by this user.
export type SignedIn = { Bindings: Env; Variables: { user: User } };

export const requireUser = createMiddleware<SignedIn>(async (c, next) => {
  const login = await loginOf(c.req.raw, c.env);
  if (!login) return c.json({ error: 'unauthenticated' }, 401);
  c.set('user', await findOrCreateUser(c.env.DB, login));
  return next();
});
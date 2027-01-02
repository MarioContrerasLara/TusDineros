import { createMiddleware } from 'hono/factory';

// Accepts changes only from the app's own pages. The browser sends the login with every request, also
// with one that another website starts, so the login alone does not prove that the user wanted it.
// A page cannot change either of these headers.
export const requireOwnPage = createMiddleware(async (c, next) => {
  if (c.req.method === 'GET' || c.req.method === 'HEAD') return next();
  const site = c.req.header('Sec-Fetch-Site');
  const own = site ? site === 'same-origin' : c.req.header('Origin') === new URL(c.req.url).origin;
  return own ? next() : c.json({ error: 'not_from_the_app' }, 403);
});
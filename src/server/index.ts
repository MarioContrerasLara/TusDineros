import { Hono } from 'hono';
import { except } from 'hono/combine';
import { health, smoke } from './features/health/health';
import { me } from './features/user/me';
import { requireUser, type SignedIn } from './features/user/require-user';

const app = new Hono<SignedIn>();

// Every API address needs a user, except the smoke check, which returns nothing private.
app.use('/api/*', except('/api/smoke', requireUser));

app.route('/api/smoke', smoke);
app.route('/api/health', health);
app.route('/api/me', me);
app.notFound((c) => c.json({ error: 'not_found' }, 404));

export default app;
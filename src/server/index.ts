import { Hono } from 'hono';
import { except } from 'hono/combine';
import { accounts } from './features/accounts/accounts';
import { health, smoke } from './features/health/health';
import { me } from './features/user/me';
import { requireUser, type SignedIn } from './features/user/require-user';
import { requireOwnPage } from './own-pages';

const app = new Hono<SignedIn>();

// Every API address needs a user, except the smoke check, which returns nothing private.
app.use('/api/*', except('/api/smoke', requireUser));
app.use('/api/*', requireOwnPage);

app.route('/api/smoke', smoke);
app.route('/api/health', health);
app.route('/api/me', me);
app.route('/api/accounts', accounts);
app.notFound((c) => c.json({ error: 'not_found' }, 404));

export default app;
import { Hono } from 'hono';
import type { Env } from './env';
import { health } from './features/health/health';

const app = new Hono<{ Bindings: Env }>();

app.route('/api/health', health);
app.route('/api/smoke', health);
app.notFound((c) => c.json({ error: 'not_found' }, 404));

export default app;
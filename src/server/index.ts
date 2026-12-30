import { Hono } from 'hono';
import { health } from './features/health/health';

const app = new Hono();

app.route('/api/health', health);
app.notFound((c) => c.json({ error: 'not_found' }, 404));

export default app;

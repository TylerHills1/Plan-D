import { Hono } from 'hono';
import { cors } from 'hono/cors';
import type { ContentfulStatusCode } from 'hono/utils/http-status';
import type { ApiErrorBody, HealthResponse } from '@plan-d/shared';
import type { AppEnv } from './env';
import { ApiError } from './lib/errors';
import { isAllowedOrigin } from './lib/cors';
import { accountRoutes } from './routes/account';
import { adminRoutes } from './routes/admin';
import { bookingRoutes } from './routes/bookings';
import { categoryRoutes } from './routes/categories';
import { itineraryRoutes } from './routes/itinerary';
import { rateRoutes } from './routes/rates';
import { destinationRoutes } from './routes/destinations';
import { flightRoutes } from './routes/flights';
import { geocodeRoutes } from './routes/geocode';
import { inviteRoutes } from './routes/invites';
import { memberRoutes } from './routes/members';
import { placeRoutes } from './routes/places';
import { pushRoutes } from './routes/push';
import { suggestionRoutes } from './routes/suggestions';
import { tripRoutes } from './routes/trips';

export const app = new Hono<AppEnv>();

app.use(
  '/api/*',
  cors({
    origin: (origin, c) => (isAllowedOrigin(origin, c.env.APP_ORIGIN) ? origin : undefined),
    allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowHeaders: ['Content-Type', 'Authorization', 'X-Admin-Secret'],
    maxAge: 600,
  }),
);

app.get('/api/v1/health', async (c) => {
  await c.env.DB.prepare('SELECT 1').first();
  return c.json({ ok: true, service: 'plan-d-api' } satisfies HealthResponse);
});

app.route('/api/v1', tripRoutes);
app.route('/api/v1', memberRoutes);
app.route('/api/v1', inviteRoutes);
app.route('/api/v1', destinationRoutes);
app.route('/api/v1', placeRoutes);
app.route('/api/v1', geocodeRoutes);
app.route('/api/v1', categoryRoutes);
app.route('/api/v1', suggestionRoutes);
app.route('/api/v1', itineraryRoutes);
app.route('/api/v1', bookingRoutes);
app.route('/api/v1', accountRoutes);
app.route('/api/v1', rateRoutes);
app.route('/api/v1', flightRoutes);
app.route('/api/v1', pushRoutes);
app.route('/api/v1', adminRoutes);

app.notFound((c) => c.json({ error: { code: 'not_found', message: 'Route not found' } } satisfies ApiErrorBody, 404));

app.onError((err, c) => {
  if (err instanceof ApiError) {
    const body: ApiErrorBody = { error: { code: err.code, message: err.message } };
    return c.json(body, err.status as ContentfulStatusCode);
  }
  console.error(err);
  const body: ApiErrorBody = { error: { code: 'internal', message: 'Something went wrong' } };
  return c.json(body, 500);
});

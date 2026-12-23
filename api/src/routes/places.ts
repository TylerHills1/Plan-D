import { Hono } from 'hono';
import { createPlaceSchema, parseInput, placeSearchSchema } from '@plan-d/shared';
import type { AppEnv } from '../env';
import { requireSession } from '../auth/middleware';
import { toPlaceView } from '../db/mappers';
import {
  findPlaceByProviderRef,
  insertPlaceStatement,
  searchPlaces,
  updatePlaceNamesStatement,
  type PlaceRow,
} from '../db/places';
import { ulid } from '../lib/ids';
import { nowIso } from '../lib/time';
import { readJson, validated } from '../lib/validate';

export const placeRoutes = new Hono<AppEnv>();

placeRoutes.get('/places', requireSession, async (c) => {
  const query = validated(parseInput(placeSearchSchema, { q: c.req.query('q') }));
  const rows = await searchPlaces(c.env.DB, query.q ?? '');
  return c.json({ places: rows.map(toPlaceView) });
});

placeRoutes.post('/places', requireSession, async (c) => {
  const body = validated(parseInput(createPlaceSchema, await readJson(c.req.raw)));

  if (body.providerRef) {
    const existing = await findPlaceByProviderRef(c.env.DB, body.providerRef);
    if (existing) {
      const localName = body.localName ?? existing.local_name;
      const countryCode = body.countryCode ?? existing.country_code;
      const changed =
        existing.name !== body.name ||
        existing.local_name !== localName ||
        existing.country_code !== countryCode;
      if (changed) {
        await updatePlaceNamesStatement(c.env.DB, existing.id, body.name, localName, countryCode).run();
        return c.json(
          toPlaceView({ ...existing, name: body.name, local_name: localName, country_code: countryCode }),
          200,
        );
      }
      return c.json(toPlaceView(existing), 200);
    }
  }

  const row: PlaceRow = {
    id: ulid(),
    level: body.level,
    name: body.name,
    local_name: body.localName ?? null,
    country_code: body.countryCode ?? null,
    lat: body.lat,
    lng: body.lng,
    bbox: body.bbox ? JSON.stringify(body.bbox) : null,
    address: body.address ?? null,
    provider_ref: body.providerRef ?? null,
    created_by: c.get('userId'),
    created_at: nowIso(),
  };
  await insertPlaceStatement(c.env.DB, row).run();
  return c.json(toPlaceView(row), 201);
});

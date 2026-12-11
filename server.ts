import 'dotenv/config';
import crypto from 'node:crypto';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ADDIS_TERMINALS, filterTerminals } from './src/data/terminals.ts';
import {
  extractBearerToken,
  requireAuth,
  requireCoordinator,
  type AuthenticatedRequest,
} from './src/server/authMiddleware.ts';
import {
  AuthServiceError,
  changeUserPassword,
  consumePasswordResetToken,
  createPasswordResetRequest,
  loginUser,
  registerUser,
  revokeSessionToken,
  updateUserProfile,
} from './src/server/authService.ts';
import {
  addUserHistory,
  clearUserHistory,
  deleteUserHistoryItem,
  listUserHistory,
} from './src/server/historyService.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

type AsyncRouteHandler = (
  req: AuthenticatedRequest,
  res: express.Response,
  next: express.NextFunction
) => Promise<unknown>;

function asyncHandler(fn: AsyncRouteHandler): express.RequestHandler {
  return (req, res, next) => {
    Promise.resolve(fn(req as AuthenticatedRequest, res, next)).catch(next);
  };
}

function asObjectBody(body: unknown): Record<string, unknown> {
  if (body && typeof body === 'object' && !Array.isArray(body)) {
    return body as Record<string, unknown>;
  }
  return {};
}

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function isValidLatLng(lat: unknown, lng: unknown): boolean {
  return (
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

async function createServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      terminalCount: ADDIS_TERMINALS.length,
      storageMode: 'postgresql',
    });
  });

  // Terminal discovery & filtering endpoint
  app.get('/api/terminals', (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q : '';
    const subcity = typeof req.query.subcity === 'string' ? req.query.subcity : 'all';
    const corridor = typeof req.query.corridor === 'string' ? req.query.corridor : 'all';

    const results = filterTerminals(ADDIS_TERMINALS, { query: q, subcity, corridor });
    res.json({
      terminals: results,
      totalCount: ADDIS_TERMINALS.length,
    });
  });

  // Place search (combines verified Addis terminals + Nominatim / LocationIQ)
  app.get('/api/geocode', async (req, res) => {
    const query = String(req.query.q || '').trim();
    if (!query) {
      return res.json({
        results: ADDIS_TERMINALS.slice(0, 6).map((t) => ({
          id: t.id,
          label: t.name,
          sublabel: `${t.locality} · Addis Ababa`,
          lat: t.lat,
          lng: t.lng,
        })),
      });
    }

    const localMatches = filterTerminals(ADDIS_TERMINALS, { query }).map((t) => ({
      id: t.id,
      label: t.name,
      sublabel: `${t.locality} · ${t.subcity}`,
      lat: t.lat,
      lng: t.lng,
    }));

    try {
      const locationIqKey = process.env.LOCATIONIQ_KEY?.trim();
      let remoteResults: Array<{
        id: string;
        label: string;
        sublabel: string;
        lat: number;
        lng: number;
      }> = [];

      if (locationIqKey && !locationIqKey.includes('your_')) {
        const url = `https://us1.locationiq.com/v1/autocomplete?key=${encodeURIComponent(
          locationIqKey
        )}&q=${encodeURIComponent(`${query}, Addis Ababa`)}&limit=5&format=json`;
        const resp = await fetch(url, { signal: AbortSignal.timeout(3500) });
        if (resp.ok) {
          const data = (await resp.json()) as Array<{
            place_id: string;
            display_name: string;
            display_place?: string;
            display_address?: string;
            lat: string;
            lon: string;
          }>;
          remoteResults = data.map((item) => ({
            id: `liq-${item.place_id}`,
            label: item.display_place || item.display_name.split(',')[0],
            sublabel: item.display_address || item.display_name,
            lat: Number(item.lat),
            lng: Number(item.lon),
          }));
        }
      } else {
        const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
          `${query}, Addis Ababa, Ethiopia`
        )}&format=json&limit=5&addressdetails=1`;
        const resp = await fetch(url, {
          headers: { 'User-Agent': 'TaxiTera-AddisDiscovery/1.0' },
          signal: AbortSignal.timeout(3500),
        });
        if (resp.ok) {
          const data = (await resp.json()) as Array<{
            place_id: number;
            display_name: string;
            name?: string;
            lat: string;
            lon: string;
          }>;
          remoteResults = data.map((item) => {
            const parts = item.display_name.split(',').map((s) => s.trim());
            return {
              id: `osm-${item.place_id}`,
              label: item.name || parts[0],
              sublabel: parts.slice(1, 4).join(', ') || item.display_name,
              lat: Number(item.lat),
              lng: Number(item.lon),
            };
          });
        }
      }

      const merged = [...localMatches];
      for (const r of remoteResults) {
        if (
          Number.isFinite(r.lat) &&
          Number.isFinite(r.lng) &&
          !merged.some((m) => Math.abs(m.lat - r.lat) < 0.001 && Math.abs(m.lng - r.lng) < 0.001)
        ) {
          merged.push(r);
        }
      }

      return res.json({ results: merged.slice(0, 8) });
    } catch {
      return res.json({
        results: localMatches,
        partialWarning: 'External place lookup unavailable; showing local terminal matches only.',
      });
    }
  });

  // Reverse geocode GPS / map clicks
  app.get('/api/reverse', async (req, res) => {
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);
    if (!isValidLatLng(lat, lng)) {
      return res.status(400).json({ error: 'Valid latitude and longitude coordinates are required.' });
    }

    try {
      const url = `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`;
      const resp = await fetch(url, {
        headers: { 'User-Agent': 'TaxiTera-AddisDiscovery/1.0' },
        signal: AbortSignal.timeout(3000),
      });
      if (resp.ok) {
        const data = (await resp.json()) as {
          name?: string;
          display_name?: string;
          address?: {
            road?: string;
            suburb?: string;
            neighbourhood?: string;
            city?: string;
          };
        };
        const label =
          data.name ||
          data.address?.road ||
          data.address?.neighbourhood ||
          data.address?.suburb ||
          `Pinned (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
        const sublabel =
          [data.address?.suburb, data.address?.city].filter(Boolean).join(', ') ||
          data.display_name ||
          'Selected map location';
        return res.json({ label, sublabel, lat, lng });
      }
    } catch {
      // Fallback to nearest verified hub label
    }

    let nearest = ADDIS_TERMINALS[0];
    let bestDist = Infinity;
    for (const p of ADDIS_TERMINALS) {
      const d = haversineKm(lat, lng, p.lat, p.lng);
      if (d < bestDist) {
        bestDist = d;
        nearest = p;
      }
    }

    const label =
      bestDist < 1.2
        ? `Near ${nearest.name}`
        : `Map Coordinate (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
    return res.json({
      label,
      sublabel: bestDist < 3 ? nearest.locality : 'Custom GPS coordinate',
      lat,
      lng,
    });
  });

  // Navigation routing endpoint: NEVER claims a fallback line is a verified road route
  app.post('/api/route', async (req, res) => {
    const { origin, destination } = req.body as {
      origin?: { lat: number; lng: number };
      destination?: { lat: number; lng: number };
    };

    if (
      !origin ||
      !destination ||
      !isValidLatLng(origin.lat, origin.lng) ||
      !isValidLatLng(destination.lat, destination.lng)
    ) {
      return res
        .status(400)
        .json({ error: 'Valid origin and destination coordinates are required.' });
    }

    try {
      const orsKey = process.env.OPENROUTESERVICE_API_KEY?.trim();
      if (orsKey && !orsKey.includes('your_')) {
        const orsResp = await fetch(
          'https://api.openrouteservice.org/v2/directions/driving-car/geojson',
          {
            method: 'POST',
            headers: {
              Authorization: orsKey,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              coordinates: [
                [origin.lng, origin.lat],
                [destination.lng, destination.lat],
              ],
            }),
            signal: AbortSignal.timeout(4500),
          }
        );
        if (orsResp.ok) {
          const geo = (await orsResp.json()) as {
            features?: Array<{
              geometry: { coordinates: Array<[number, number]> };
              properties: { summary: { distance: number; duration: number } };
            }>;
          };
          const feat = geo.features?.[0];
          if (feat) {
            const distanceKm = Number((feat.properties.summary.distance / 1000).toFixed(2));
            const durationMin = Math.max(1, Math.round(feat.properties.summary.duration / 60));
            const coordinates = feat.geometry.coordinates.map(
              ([lng, lat]) => [lat, lng] as [number, number]
            );
            return res.json({
              isVerifiedRoadRoute: true,
              provider: 'openrouteservice',
              distanceKm,
              durationMin,
              coordinates,
            });
          }
        }
      }

      const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${origin.lng},${origin.lat};${destination.lng},${destination.lat}?overview=full&geometries=geojson`;
      const osrmResp = await fetch(osrmUrl, { signal: AbortSignal.timeout(4500) });
      if (osrmResp.ok) {
        const data = (await osrmResp.json()) as {
          routes?: Array<{
            distance: number;
            duration: number;
            geometry: { coordinates: Array<[number, number]> };
          }>;
        };
        const route = data.routes?.[0];
        if (route) {
          const distanceKm = Number((route.distance / 1000).toFixed(2));
          const durationMin = Math.max(1, Math.round(route.duration / 60));
          const coordinates = route.geometry.coordinates.map(
            ([lng, lat]) => [lat, lng] as [number, number]
          );
          return res.json({
            isVerifiedRoadRoute: true,
            provider: 'osrm',
            distanceKm,
            durationMin,
            coordinates,
          });
        }
      }
    } catch {
      // Fall through to honest straight-line reference response
    }

    const straightLineKm = Number(
      haversineKm(origin.lat, origin.lng, destination.lat, destination.lng).toFixed(2)
    );
    return res.json({
      isVerifiedRoadRoute: false,
      provider: 'straight_line_only',
      distanceKm: straightLineKm,
      durationMin: null,
      coordinates: [
        [origin.lat, origin.lng],
        [destination.lat, destination.lng],
      ],
      warning:
        'Live street-routing service is currently unreachable. Showing straight-line distance only (not a verified driving route).',
    });
  });

  // Database-backed authentication endpoints (PostgreSQL + scrypt + HMAC-SHA256 Bearer sessions)
  app.post(
    '/api/auth/register',
    asyncHandler(async (req, res) => {
      const body = asObjectBody(req.body);
      const result = await registerUser({
        name: body.name,
        fullName: body.fullName,
        username: body.username,
        email: body.email,
        password: body.password,
        role: body.role,
        inviteCode: body.inviteCode,
        coordinatorInviteCode: body.coordinatorInviteCode,
      });
      res.status(201).json(result);
    })
  );

  app.post(
    '/api/auth/login',
    asyncHandler(async (req, res) => {
      const body = asObjectBody(req.body);
      const result = await loginUser({
        identifier: body.identifier,
        email: body.email,
        username: body.username,
        password: body.password,
      });
      res.json(result);
    })
  );

  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
    res.json({ user: req.auth!.user });
  });

  app.post(
    '/api/auth/logout',
    asyncHandler(async (req, res) => {
      const token = extractBearerToken(req);
      if (token) {
        await revokeSessionToken(token);
      }
      res.json({ ok: true });
    })
  );

  app.get('/api/auth/profile', requireAuth, (req: AuthenticatedRequest, res) => {
    res.json({ user: req.auth!.user });
  });

  const handleProfileUpdate = asyncHandler(async (req, res) => {
    const body = asObjectBody(req.body);
    const updated = await updateUserProfile(req.auth!.user.id, {
      name: body.name,
      fullName: body.fullName,
      username: body.username,
      email: body.email,
      role: body.role,
    });
    res.json({ user: updated });
  });

  app.patch('/api/auth/profile', requireAuth, handleProfileUpdate);
  app.put('/api/auth/profile', requireAuth, handleProfileUpdate);

  const handleChangePassword = asyncHandler(async (req, res) => {
    const body = asObjectBody(req.body);
    const result = await changeUserPassword(req.auth!.user.id, {
      currentPassword: body.currentPassword,
      newPassword: body.newPassword,
    });
    res.json(result);
  });

  app.post('/api/auth/change-password', requireAuth, handleChangePassword);
  app.patch('/api/auth/password', requireAuth, handleChangePassword);

  const handleForgotPassword = asyncHandler(async (req, res) => {
    const body = asObjectBody(req.body);
    const result = await createPasswordResetRequest(body.email);
    res.json(result);
  });

  app.post('/api/auth/forgot-password', handleForgotPassword);
  app.post('/api/auth/password-reset/request', handleForgotPassword);

  app.post(
    '/api/auth/reset-password',
    asyncHandler(async (req, res) => {
      const body = asObjectBody(req.body);
      const result = await consumePasswordResetToken({
        token: body.token,
        newPassword: body.newPassword,
      });
      res.json(result);
    })
  );

  app.get('/api/auth/coordinator-check', requireAuth, requireCoordinator, (req: AuthenticatedRequest, res) => {
    res.json({
      authorized: true,
      role: req.auth!.user.role,
      userId: req.auth!.user.id,
    });
  });

  // PostgreSQL-backed search history endpoints with strict per-user ownership
  app.get(
    '/api/history',
    requireAuth,
    asyncHandler(async (req, res) => {
      const items = await listUserHistory(req.auth!.user.id);
      res.json({ items });
    })
  );

  app.post(
    '/api/history',
    requireAuth,
    asyncHandler(async (req, res) => {
      const body = asObjectBody(req.body);
      const result = await addUserHistory(req.auth!.user.id, {
        query: body.query,
        originQuery: body.originQuery,
        destinationQuery: body.destinationQuery,
        subcityFilter: body.subcityFilter,
        corridorFilter: body.corridorFilter,
        resultCount: body.resultCount,
        selectedTerminalId: body.selectedTerminalId,
      });
      res.status(201).json(result);
    })
  );

  app.delete(
    '/api/history/:id',
    requireAuth,
    asyncHandler(async (req, res) => {
      const result = await deleteUserHistoryItem(req.auth!.user.id, req.params.id);
      if (!result.deleted) {
        return res.status(404).json({ error: 'Search history entry not found.' });
      }
      res.json({ items: result.items });
    })
  );

  app.delete(
    '/api/history',
    requireAuth,
    asyncHandler(async (req, res) => {
      const items = await clearUserHistory(req.auth!.user.id);
      res.json({ items });
    })
  );

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  app.use(
    (
      err: unknown,
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction
    ) => {
      if (err instanceof AuthServiceError) {
        return res.status(err.status).json({
          error: err.message,
          ...(err.code === 'PASSWORD_RESET_UNSUPPORTED' ? { deliveryConfigured: false } : {}),
          ...(err.code ? { code: err.code } : {}),
        });
      }

      if (
        err instanceof SyntaxError &&
        'status' in err &&
        (err as SyntaxError & { status?: unknown }).status === 400
      ) {
        return res.status(400).json({ error: 'Invalid JSON request payload.' });
      }

      const message = err instanceof Error ? err.message : 'Unknown error';
      console.error('Unhandled API error:', message);
      return res.status(500).json({ error: 'Internal server error.' });
    }
  );

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    const indexHtmlPath = path.join(distPath, 'index.html');
    app.use(express.static(distPath, { maxAge: '1h' }));
    app.get('*', (_req, res) => {
      if (!fs.existsSync(indexHtmlPath)) {
        return res
          .status(503)
          .send('Production build missing. Run "npm run build" before starting the server.');
      }
      res.sendFile(indexHtmlPath);
    });
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`TaxiTera server listening on http://localhost:${port}`);
  });
}

createServer();

import type express from 'express';
import {
  authenticateSessionToken,
  type SafeAuthUser,
  type UserRole,
} from './authService.ts';

export interface RequestAuthContext {
  user: SafeAuthUser;
  token: string;
  jti: string;
  iat: number;
  exp: number;
}

export interface AuthenticatedRequest extends express.Request {
  auth?: RequestAuthContext;
}

export function extractBearerToken(req: express.Request): string | null {
  const header = req.header('authorization') ?? '';
  if (!header.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length).trim();
  return token || null;
}

export async function authenticateRequest(
  req: express.Request
): Promise<RequestAuthContext | null> {
  const token = extractBearerToken(req);
  if (!token) return null;

  const authenticated = await authenticateSessionToken(token);
  if (!authenticated) return null;

  return {
    user: authenticated.user,
    token,
    jti: authenticated.payload.jti,
    iat: authenticated.payload.iat,
    exp: authenticated.payload.exp,
  };
}

export async function requireAuth(
  req: AuthenticatedRequest,
  res: express.Response,
  next: express.NextFunction
): Promise<void> {
  try {
    const auth = await authenticateRequest(req);
    if (!auth) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    req.auth = auth;
    next();
  } catch (err) {
    next(err);
  }
}

export function requireRole(...allowedRoles: UserRole[]): express.RequestHandler {
  return (req: AuthenticatedRequest, res: express.Response, next: express.NextFunction) => {
    if (!req.auth) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (!allowedRoles.includes(req.auth.user.role)) {
      res.status(403).json({ error: 'Forbidden: insufficient role permissions.' });
      return;
    }
    next();
  };
}

export const requireCoordinator = requireRole('coordinator');

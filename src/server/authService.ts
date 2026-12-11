import crypto from 'node:crypto';
import { and, eq, gt, isNull, lte, ne, or, sql } from 'drizzle-orm';
import { getDb } from '../db/index.ts';
import { passwordResets, revokedTokens, users } from '../db/schema.ts';

export type UserRole = 'passenger' | 'coordinator';

export interface SafeAuthUser {
  id: string;
  name: string;
  fullName: string;
  username: string;
  email: string;
  role: UserRole;
  createdAt: string;
  updatedAt: string;
}

export interface SessionTokenPayload {
  sub: string;
  role: UserRole;
  tv: number;
  jti: string;
  iat: number;
  exp: number;
}

export class AuthServiceError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'AuthServiceError';
    this.status = status;
    this.code = code;
  }
}

const TOKEN_TTL_MS = 1000 * 60 * 60 * 24; // 24 hours
const RESET_TOKEN_TTL_MS = 1000 * 60 * 30; // 30 minutes
const USERNAME_REGEX = /^[a-z0-9._-]{3,30}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Server-side HMAC signing key; reads SESSION_SECRET from process.env with a safe random runtime fallback.
const RESOLVED_SESSION_SECRET = (() => {
  const configured = process.env.SESSION_SECRET?.trim();
  if (configured && configured.length >= 16) {
    return configured;
  }
  return crypto.randomBytes(32).toString('hex');
})();

export function normalizeRole(rawRole: string | null | undefined): UserRole {
  return rawRole === 'coordinator' ? 'coordinator' : 'passenger';
}

export function serializeUser(row: typeof users.$inferSelect): SafeAuthUser {
  return {
    id: row.id,
    name: row.fullName,
    fullName: row.fullName,
    username: row.username,
    email: row.email,
    role: normalizeRole(row.role),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function hashPassword(password: string, saltHex?: string): { hash: string; salt: string } {
  const salt = saltHex ?? crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { hash: derived, salt };
}

export function verifyPassword(password: string, storedHash: string, storedSalt: string): boolean {
  if (!storedHash || !storedSalt) return false;
  const candidate = crypto.scryptSync(password, storedSalt, 64);
  const expected = Buffer.from(storedHash, 'hex');
  if (candidate.length !== expected.length) return false;
  return crypto.timingSafeEqual(candidate, expected);
}

export function signSessionToken(
  user: { id: string; role: UserRole; tokenVersion: number },
  issuedAt = Date.now()
): string {
  const payload: SessionTokenPayload = {
    sub: user.id,
    role: user.role,
    tv: user.tokenVersion,
    jti: crypto.randomUUID(),
    iat: issuedAt,
    exp: issuedAt + TOKEN_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', RESOLVED_SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string): SessionTokenPayload | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return null;

  const expectedSig = crypto
    .createHmac('sha256', RESOLVED_SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  const a = Buffer.from(providedSig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as Partial<SessionTokenPayload>;
    const now = Date.now();
    if (
      !parsed.sub ||
      typeof parsed.sub !== 'string' ||
      !parsed.jti ||
      typeof parsed.jti !== 'string' ||
      typeof parsed.tv !== 'number' ||
      !Number.isInteger(parsed.tv) ||
      parsed.tv < 1 ||
      typeof parsed.iat !== 'number' ||
      typeof parsed.exp !== 'number' ||
      parsed.exp <= now
    ) {
      return null;
    }

    return {
      sub: parsed.sub,
      role: normalizeRole(parsed.role),
      tv: parsed.tv,
      jti: parsed.jti,
      iat: parsed.iat,
      exp: parsed.exp,
    };
  } catch {
    return null;
  }
}

export async function cleanupExpiredRevokedTokens(now = new Date()): Promise<number> {
  const db = getDb();
  const removed = await db
    .delete(revokedTokens)
    .where(lte(revokedTokens.expiresAt, now))
    .returning({ jti: revokedTokens.jti });
  return removed.length;
}

export async function authenticateSessionToken(
  token: string
): Promise<{ user: SafeAuthUser; payload: SessionTokenPayload } | null> {
  const payload = verifySessionToken(token);
  if (!payload) return null;

  const db = getDb();
  const [row] = await db
    .select({
      user: users,
      revokedJti: revokedTokens.jti,
    })
    .from(users)
    .leftJoin(revokedTokens, eq(revokedTokens.jti, payload.jti))
    .where(eq(users.id, payload.sub))
    .limit(1);

  if (!row) return null;
  if (row.revokedJti !== null) return null;
  if (row.user.tokenVersion !== payload.tv) return null;

  return {
    user: serializeUser(row.user),
    payload,
  };
}

export async function revokeSessionToken(token: string): Promise<void> {
  const payload = verifySessionToken(token);
  if (!payload) return;

  const db = getDb();
  try {
    await db
      .insert(revokedTokens)
      .values({
        jti: payload.jti,
        userId: payload.sub,
        expiresAt: new Date(payload.exp),
      })
      .onConflictDoNothing({ target: revokedTokens.jti });
  } catch (err) {
    // If the user record no longer exists (FK violation 23503), the token is already unusable.
    if (extractPgErrorCode(err) !== '23503') {
      throw err;
    }
  }

  await cleanupExpiredRevokedTokens();
}

function validateFullNameInput(raw: unknown): string {
  const clean = typeof raw === 'string' ? raw.trim() : '';
  if (clean.length < 2 || clean.length > 60) {
    throw new AuthServiceError('Full name must be between 2 and 60 characters.', 400);
  }
  return clean;
}

function validateEmailInput(raw: unknown): string {
  const clean = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
  if (!clean || clean.length > 254 || !EMAIL_REGEX.test(clean)) {
    throw new AuthServiceError('Please provide a valid email address.', 400);
  }
  return clean;
}

function validateUsernameInput(raw: unknown): string {
  const clean = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
  if (!USERNAME_REGEX.test(clean) || !/[a-z0-9]/.test(clean)) {
    throw new AuthServiceError(
      'Username must be 3–30 characters using lowercase letters, numbers, dots, underscores, or hyphens.',
      400
    );
  }
  return clean;
}

function validatePasswordInput(raw: unknown, label = 'Password'): string {
  const clean = typeof raw === 'string' ? raw : '';
  if (clean.length < 8) {
    throw new AuthServiceError(`${label} must be at least 8 characters long.`, 400);
  }
  if (clean.length > 128) {
    throw new AuthServiceError(`${label} must be 128 characters or fewer.`, 400);
  }
  return clean;
}

function verifyCoordinatorInviteCode(candidateRaw: unknown): { configured: boolean; valid: boolean } {
  const expected = process.env.COORDINATOR_INVITE_CODE?.trim();
  if (!expected) {
    return { configured: false, valid: false };
  }
  const candidate = typeof candidateRaw === 'string' ? candidateRaw.trim() : '';
  if (!candidate) {
    return { configured: true, valid: false };
  }
  const expectedDigest = crypto.createHash('sha256').update(expected, 'utf8').digest();
  const candidateDigest = crypto.createHash('sha256').update(candidate, 'utf8').digest();
  return {
    configured: true,
    valid: crypto.timingSafeEqual(expectedDigest, candidateDigest),
  };
}

async function generateUniqueUsername(email: string): Promise<string> {
  const db = getDb();
  const localPart = email.split('@')[0] ?? 'commuter';
  let base = localPart
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '')
    .slice(0, 22);
  if (base.length < 3 || !/[a-z0-9]/.test(base)) {
    base = `user_${base}`.replace(/[^a-z0-9._-]/g, '');
  }
  if (base.length < 3) {
    base = 'commuter';
  }

  const existingBase = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.username, base))
    .limit(1);
  if (existingBase.length === 0) {
    return base;
  }

  for (let i = 0; i < 6; i += 1) {
    const suffix = crypto.randomBytes(3).toString('hex');
    const candidate = `${base.slice(0, 23)}_${suffix}`;
    const found = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.username, candidate))
      .limit(1);
    if (found.length === 0) {
      return candidate;
    }
  }

  return `user_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
}

function extractPgErrorCode(err: unknown): string | undefined {
  if (!err || typeof err !== 'object') return undefined;
  const direct = (err as { code?: unknown }).code;
  if (typeof direct === 'string') return direct;
  const cause = (err as { cause?: unknown }).cause;
  if (cause && typeof cause === 'object') {
    const nested = (cause as { code?: unknown }).code;
    if (typeof nested === 'string') return nested;
  }
  return undefined;
}

function extractPgConstraint(err: unknown): string | undefined {
  if (!err || typeof err !== 'object') return undefined;
  const direct = (err as { constraint?: unknown }).constraint;
  if (typeof direct === 'string') return direct;
  const cause = (err as { cause?: unknown }).cause;
  if (cause && typeof cause === 'object') {
    const nested = (cause as { constraint?: unknown }).constraint;
    if (typeof nested === 'string') return nested;
  }
  return undefined;
}

export function isPasswordResetDeliveryConfigured(): boolean {
  const hasSmtp = Boolean(process.env.SMTP_HOST?.trim() && process.env.SMTP_FROM?.trim());
  const hasResend = Boolean(process.env.RESEND_API_KEY?.trim());
  const hasSendgrid = Boolean(process.env.SENDGRID_API_KEY?.trim());
  return hasSmtp || hasResend || hasSendgrid;
}

export async function registerUser(input: {
  name?: unknown;
  fullName?: unknown;
  username?: unknown;
  email?: unknown;
  password?: unknown;
  role?: unknown;
  inviteCode?: unknown;
  coordinatorInviteCode?: unknown;
}): Promise<{ token: string; user: SafeAuthUser }> {
  const fullName = validateFullNameInput(input.fullName ?? input.name);
  const email = validateEmailInput(input.email);
  const password = validatePasswordInput(input.password);

  let role: UserRole = 'passenger';
  if (input.role !== undefined && input.role !== null && input.role !== '') {
    if (input.role !== 'passenger' && input.role !== 'coordinator') {
      throw new AuthServiceError('Role must be either passenger or coordinator.', 400);
    }
    role = input.role;
  }

  if (role === 'coordinator') {
    const inviteCheck = verifyCoordinatorInviteCode(
      input.inviteCode ?? input.coordinatorInviteCode
    );
    if (!inviteCheck.configured) {
      throw new AuthServiceError(
        'Coordinator registration is currently disabled because no invite code is configured on the server.',
        503
      );
    }
    if (!inviteCheck.valid) {
      throw new AuthServiceError('Invalid coordinator invite code.', 403);
    }
  }

  const username =
    input.username !== undefined
      ? validateUsernameInput(input.username)
      : await generateUniqueUsername(email);

  const db = getDb();

  const existingEmail = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);
  if (existingEmail.length > 0) {
    throw new AuthServiceError('An account with this email already exists.', 409);
  }

  const existingUsername = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.username, username))
    .limit(1);
  if (existingUsername.length > 0) {
    throw new AuthServiceError('This username is already taken.', 409);
  }

  const { hash, salt } = hashPassword(password);

  try {
    const [created] = await db
      .insert(users)
      .values({
        fullName,
        username,
        email,
        passwordHash: hash,
        passwordSalt: salt,
        role,
      })
      .returning();

    const safeUser = serializeUser(created);
    const token = signSessionToken({
      id: safeUser.id,
      role: safeUser.role,
      tokenVersion: created.tokenVersion,
    });
    return { token, user: safeUser };
  } catch (err) {
    if (extractPgErrorCode(err) === '23505') {
      const constraint = extractPgConstraint(err) ?? '';
      if (constraint.includes('username')) {
        throw new AuthServiceError('This username is already taken.', 409);
      }
      throw new AuthServiceError('An account with this email already exists.', 409);
    }
    throw err;
  }
}

export async function loginUser(input: {
  identifier?: unknown;
  email?: unknown;
  username?: unknown;
  password?: unknown;
}): Promise<{ token: string; user: SafeAuthUser }> {
  const rawIdentifier = input.identifier ?? input.email ?? input.username;
  const loginKey = typeof rawIdentifier === 'string' ? rawIdentifier.trim().toLowerCase() : '';
  const password = typeof input.password === 'string' ? input.password : '';

  if (!loginKey || !password) {
    throw new AuthServiceError('Email or username and password are required.', 400);
  }

  const db = getDb();
  const [found] = await db
    .select()
    .from(users)
    .where(or(eq(users.email, loginKey), eq(users.username, loginKey)))
    .limit(1);

  if (!found || !verifyPassword(password, found.passwordHash, found.passwordSalt)) {
    throw new AuthServiceError('Invalid email/username or password.', 401);
  }

  const safeUser = serializeUser(found);
  const token = signSessionToken({
    id: safeUser.id,
    role: safeUser.role,
    tokenVersion: found.tokenVersion,
  });
  return { token, user: safeUser };
}

export async function getUserById(userId: string): Promise<SafeAuthUser | null> {
  if (!userId) return null;
  const db = getDb();
  const [found] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  return found ? serializeUser(found) : null;
}

export async function updateUserProfile(
  userId: string,
  input: {
    name?: unknown;
    fullName?: unknown;
    username?: unknown;
    email?: unknown;
    role?: unknown;
  }
): Promise<SafeAuthUser> {
  if (input.role !== undefined) {
    throw new AuthServiceError('Account role cannot be modified through profile updates.', 403);
  }

  const updates: {
    fullName?: string;
    username?: string;
    email?: string;
    updatedAt: Date;
  } = {
    updatedAt: new Date(),
  };

  const rawFullName = input.fullName ?? input.name;
  if (rawFullName !== undefined) {
    updates.fullName = validateFullNameInput(rawFullName);
  }
  if (input.username !== undefined) {
    updates.username = validateUsernameInput(input.username);
  }
  if (input.email !== undefined) {
    updates.email = validateEmailInput(input.email);
  }

  if (
    updates.fullName === undefined &&
    updates.username === undefined &&
    updates.email === undefined
  ) {
    throw new AuthServiceError(
      'Provide at least one profile field to update (fullName, username, or email).',
      400
    );
  }

  const db = getDb();

  if (updates.email) {
    const conflict = await db
      .select({ id: users.id })
      .from(users)
      .where(and(eq(users.email, updates.email), ne(users.id, userId)))
      .limit(1);
    if (conflict.length > 0) {
      throw new AuthServiceError('An account with this email already exists.', 409);
    }
  }

  if (updates.username) {
    const conflict = await db
      .select({ id: users.id })
      .from(users)
      .where(and(eq(users.username, updates.username), ne(users.id, userId)))
      .limit(1);
    if (conflict.length > 0) {
      throw new AuthServiceError('This username is already taken.', 409);
    }
  }

  try {
    const [updated] = await db
      .update(users)
      .set(updates)
      .where(eq(users.id, userId))
      .returning();

    if (!updated) {
      throw new AuthServiceError('Account not found.', 404);
    }

    return serializeUser(updated);
  } catch (err) {
    if (extractPgErrorCode(err) === '23505') {
      const constraint = extractPgConstraint(err) ?? '';
      if (constraint.includes('username')) {
        throw new AuthServiceError('This username is already taken.', 409);
      }
      throw new AuthServiceError('An account with this email already exists.', 409);
    }
    throw err;
  }
}

export async function changeUserPassword(
  userId: string,
  input: { currentPassword?: unknown; newPassword?: unknown }
): Promise<{ ok: true; token: string; user: SafeAuthUser }> {
  const currentPassword =
    typeof input.currentPassword === 'string' ? input.currentPassword : '';
  if (!currentPassword) {
    throw new AuthServiceError('Current password is required.', 400);
  }
  const newPassword = validatePasswordInput(input.newPassword, 'New password');
  if (currentPassword === newPassword) {
    throw new AuthServiceError('New password must be different from your current password.', 400);
  }

  const db = getDb();
  const [found] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (!found) {
    throw new AuthServiceError('Account not found.', 404);
  }

  if (!verifyPassword(currentPassword, found.passwordHash, found.passwordSalt)) {
    throw new AuthServiceError('Current password is incorrect.', 401);
  }

  const { hash, salt } = hashPassword(newPassword);
  const [updated] = await db
    .update(users)
    .set({
      passwordHash: hash,
      passwordSalt: salt,
      tokenVersion: sql`${users.tokenVersion} + 1`,
      updatedAt: new Date(),
    })
    .where(eq(users.id, userId))
    .returning();

  const safeUser = serializeUser(updated);
  const freshToken = signSessionToken({
    id: safeUser.id,
    role: safeUser.role,
    tokenVersion: updated.tokenVersion,
  });

  return {
    ok: true,
    token: freshToken,
    user: safeUser,
  };
}

/**
 * Database-backed password reset preparation (used only once a delivery provider is configured).
 */
export async function createPasswordResetRequest(emailRaw: unknown): Promise<{
  deliveryConfigured: false;
  message: string;
}> {
  validateEmailInput(emailRaw);

  if (!isPasswordResetDeliveryConfigured()) {
    throw new AuthServiceError(
      'Password recovery email delivery is not configured in this environment. No reset email was sent.',
      501,
      'PASSWORD_RESET_UNSUPPORTED'
    );
  }

  return {
    deliveryConfigured: false,
    message: 'Password recovery email delivery is not configured.',
  };
}

export async function consumePasswordResetToken(input: {
  token?: unknown;
  newPassword?: unknown;
}): Promise<{ ok: true }> {
  if (!isPasswordResetDeliveryConfigured()) {
    throw new AuthServiceError(
      'Password recovery is unavailable because no token delivery provider is configured.',
      501,
      'PASSWORD_RESET_UNSUPPORTED'
    );
  }

  const rawToken = typeof input.token === 'string' ? input.token.trim() : '';
  const newPassword = validatePasswordInput(input.newPassword, 'New password');
  if (!rawToken) {
    throw new AuthServiceError('Reset token is required.', 400);
  }

  const tokenHash = crypto.createHash('sha256').update(rawToken, 'utf8').digest('hex');
  const db = getDb();

  await db.transaction(async (tx) => {
    const now = new Date();
    const [resetRow] = await tx
      .select()
      .from(passwordResets)
      .where(
        and(
          eq(passwordResets.tokenHash, tokenHash),
          isNull(passwordResets.usedAt),
          gt(passwordResets.expiresAt, now)
        )
      )
      .limit(1);

    if (!resetRow) {
      throw new AuthServiceError('Invalid or expired password reset token.', 400);
    }

    const { hash, salt } = hashPassword(newPassword);
    await tx
      .update(users)
      .set({
        passwordHash: hash,
        passwordSalt: salt,
        tokenVersion: sql`${users.tokenVersion} + 1`,
        updatedAt: now,
      })
      .where(eq(users.id, resetRow.userId));

    await tx
      .update(passwordResets)
      .set({ usedAt: now })
      .where(eq(passwordResets.id, resetRow.id));
  });

  return { ok: true };
}

export const PASSWORD_RESET_TTL_MS = RESET_TOKEN_TTL_MS;

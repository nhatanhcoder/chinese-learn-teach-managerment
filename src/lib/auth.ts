/**
 * JWT utilities and password hashing helpers.
 * src/lib/auth.ts
 */

import { SignJWT, jwtVerify } from 'jose';
import * as bcryptjs from 'bcryptjs';

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET ?? 'please-set-jwt-secret-in-env-min-32-chars!!'
);

const REFRESH_SECRET = new TextEncoder().encode(
  process.env.REFRESH_TOKEN_SECRET ?? 'please-set-refresh-secret-in-env-min-32-chars!!'
);

// --- Types ---

export interface JwtPayload {
  sub: string;       // user UUID
  email: string;
  role: 'admin' | 'teacher' | 'student';
  status: 'pending' | 'active' | 'suspended';
  hsk_level?: number | null;
}

// --- Access Token ---

/**
 * Sign a new access token (TTL: 15 minutes).
 */
export async function signAccessToken(payload: JwtPayload): Promise<string> {
  const expiresIn = process.env.JWT_EXPIRES_IN ?? '15m';
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .sign(JWT_SECRET);
}

/**
 * Verify and decode an access token.
 * Throws if invalid or expired.
 */
export async function verifyAccessToken(token: string): Promise<JwtPayload> {
  const { payload } = await jwtVerify(token, JWT_SECRET);
  return payload as unknown as JwtPayload;
}

// --- Refresh Token ---

/**
 * Sign a new refresh token (TTL: 7 days).
 */
export async function signRefreshToken(sub: string): Promise<string> {
  const expiresIn = process.env.REFRESH_TOKEN_EXPIRES_IN ?? '7d';
  return new SignJWT({ sub })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .sign(REFRESH_SECRET);
}

/**
 * Verify and decode a refresh token.
 * Throws if invalid or expired.
 */
export async function verifyRefreshToken(token: string): Promise<{ sub: string }> {
  const { payload } = await jwtVerify(token, REFRESH_SECRET);
  return { sub: payload.sub as string };
}

// --- Password ---

const BCRYPT_COST = 12;

/**
 * Hash a plain-text password with bcrypt.
 */
export async function hashPassword(plain: string): Promise<string> {
  return bcryptjs.hash(plain, BCRYPT_COST);
}

/**
 * Compare a plain-text password against a bcrypt hash.
 */
export async function comparePassword(plain: string, hash: string): Promise<boolean> {
  return bcryptjs.compare(plain, hash);
}

// --- Bearer token extraction ---

/**
 * Extract Bearer token from an Authorization header string.
 * Returns null if not found or malformed.
 */
export function extractBearerToken(authHeader: string | null): string | null {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  return token.length > 0 ? token : null;
}

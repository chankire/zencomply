/**
 * Server-side session management using signed JWTs in httpOnly cookies.
 * Uses `jose` (same library next-auth uses internally) — no external auth provider needed.
 *
 * Cookie: zencomplyai_session (httpOnly, Secure, SameSite=Lax, 24h)
 */

import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';

const SESSION_COOKIE = 'zencomplyai_session';
const SESSION_MAX_AGE = 24 * 60 * 60; // 24 hours in seconds

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  orgId: string;
  orgName: string;
  role: string;
  isDemo: boolean;
}

function getSecret(): Uint8Array {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error('AUTH_SECRET environment variable is not set');
  return new TextEncoder().encode(secret);
}

// ---------------------------------------------------------------------------
// Create & set session cookie
// ---------------------------------------------------------------------------

export async function createSession(user: SessionUser): Promise<void> {
  const secret = getSecret();
  const token = await new SignJWT({ ...user })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('24h')
    .sign(secret);

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: SESSION_MAX_AGE,
    path: '/',
  });
}

// ---------------------------------------------------------------------------
// Read & verify session
// ---------------------------------------------------------------------------

export async function getSession(): Promise<SessionUser | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE)?.value;
    if (!token) return null;

    const secret = getSecret();
    const { payload } = await jwtVerify(token, secret);
    return payload as unknown as SessionUser;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Delete session (logout)
// ---------------------------------------------------------------------------

export async function deleteSession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}

export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getSession } from '@/lib/session';

export interface StaffMember {
  id: string;
  name: string;
}

/**
 * Returns the organisation's canonical carer name list.
 *
 * Auth: requires a valid JWT session cookie. The user's email is read
 * from the verified session — never from the request body.
 *
 * Gating: email must appear in STAFF_LIST_ALLOWED_EMAILS, or the email
 * domain must appear in STAFF_LIST_ALLOWED_DOMAINS (comma-separated,
 * no leading @ — e.g. "rightathome.ie,testco.com").
 *
 * The list itself is stored base64-encoded in STAFF_LIST_B64 so it never
 * appears in plaintext in env-var logs or Vercel dashboard previews.
 */
export async function POST() {
  // Auth check — must be logged in
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ carers: [] }, { status: 401 });
  }

  const email = session.email.trim().toLowerCase();

  // --- authorisation: allowed emails and domains ---
  const allowedEmails = (process.env.STAFF_LIST_ALLOWED_EMAILS ?? '')
    .split(',')
    .map(e => e.trim().toLowerCase())
    .filter(Boolean);

  const allowedDomains = (process.env.STAFF_LIST_ALLOWED_DOMAINS ?? '')
    .split(',')
    .map(d => d.trim().toLowerCase().replace(/^@/, '')) // strip accidental leading @
    .filter(Boolean);

  const emailDomain = email.split('@')[1] ?? '';

  const isAllowed =
    allowedEmails.includes(email) ||
    (allowedDomains.length > 0 && allowedDomains.includes(emailDomain));

  if (!isAllowed) {
    return NextResponse.json({ carers: [] });
  }

  // --- decode staff list ---
  const b64 = process.env.STAFF_LIST_B64 ?? '';
  if (!b64) return NextResponse.json({ carers: [] });

  try {
    const json = Buffer.from(b64, 'base64').toString('utf8');
    const carers = JSON.parse(json) as StaffMember[];
    return NextResponse.json({ carers });
  } catch {
    console.error('Failed to decode STAFF_LIST_B64');
    return NextResponse.json({ carers: [] });
  }
}

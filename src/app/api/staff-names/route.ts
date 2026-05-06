import { NextRequest, NextResponse } from 'next/server';

export interface StaffMember {
  id: string;
  name: string;
}

/**
 * Returns the organisation's canonical carer name list.
 *
 * Gating: the caller passes their account email; the server checks it against
 * STAFF_LIST_ALLOWED_EMAILS (specific addresses) and STAFF_LIST_ALLOWED_DOMAINS
 * (whole domains, e.g. rightathome.ie). Neither header nor session is used —
 * the email is client-supplied but the worst exposure is a name list, not PII data.
 *
 * The list itself is stored base64-encoded in STAFF_LIST_B64 so it never appears
 * in plaintext in any env-var log or Vercel dashboard preview.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json() as { email?: string };
    const email = (body.email ?? '').trim().toLowerCase();

    if (!email) {
      return NextResponse.json({ carers: [] });
    }

    // --- authorisation check ---
    const allowedEmails = (process.env.STAFF_LIST_ALLOWED_EMAILS ?? '')
      .split(',')
      .map(e => e.trim().toLowerCase())
      .filter(Boolean);

    const allowedDomains = (process.env.STAFF_LIST_ALLOWED_DOMAINS ?? '')
      .split(',')
      .map(d => d.trim().toLowerCase())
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
    if (!b64) {
      return NextResponse.json({ carers: [] });
    }

    let carers: StaffMember[] = [];
    try {
      const json = Buffer.from(b64, 'base64').toString('utf8');
      carers = JSON.parse(json) as StaffMember[];
    } catch {
      console.error('Failed to decode STAFF_LIST_B64');
      return NextResponse.json({ carers: [] });
    }

    return NextResponse.json({ carers });
  } catch {
    return NextResponse.json({ carers: [] });
  }
}

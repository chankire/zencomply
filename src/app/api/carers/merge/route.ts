export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/session';
import { mergeCarersInDb } from '@/lib/db-storage';

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const { canonicalName, carerIds } = await req.json() as {
      canonicalName?: string;
      carerIds?: string[];
    };

    if (!canonicalName || !Array.isArray(carerIds) || carerIds.length < 2) {
      return NextResponse.json(
        { error: 'canonicalName and at least 2 carerIds are required' },
        { status: 400 },
      );
    }

    await mergeCarersInDb(session.orgId, canonicalName, carerIds);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('/api/carers/merge POST error:', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/session';
import { updateCorrectiveActionInDb } from '@/lib/db-storage';

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;
  try {
    const updates = await req.json() as Record<string, unknown>;
    await updateCorrectiveActionInDb(session.orgId, id, updates);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('/api/corrective-actions/[id] PATCH error:', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

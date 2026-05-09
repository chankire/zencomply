export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getSession } from '@/lib/session';
import { getCarersFromDb, clearOrgData } from '@/lib/db-storage';

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const carers = await getCarersFromDb(session.orgId);
    return NextResponse.json({ carers });
  } catch (err) {
    console.error('/api/carers GET error:', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

// Clear all org data (used by "Replace" on upload page)
export async function DELETE() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    await clearOrgData(session.orgId);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('/api/carers DELETE error:', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

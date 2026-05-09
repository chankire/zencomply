export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getSession } from '@/lib/session';
import { getCorrectiveActionsFromDb } from '@/lib/db-storage';

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const actions = await getCorrectiveActionsFromDb(session.orgId);
    return NextResponse.json({ actions });
  } catch (err) {
    console.error('/api/corrective-actions GET error:', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

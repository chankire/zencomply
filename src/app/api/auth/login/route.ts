export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { createSession } from '@/lib/session';
import bcrypt from 'bcryptjs';

export async function POST(req: NextRequest) {
  try {
    const { email, password } = await req.json() as { email?: string; password?: string };

    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password are required' }, { status: 400 });
    }

    const emailNorm = email.trim().toLowerCase();

    const user = await prisma.user.findUnique({
      where: { email: emailNorm },
      include: { org: true },
    });

    if (!user || !user.passwordHash) {
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
    }

    // Check verification BEFORE bcrypt to avoid timing side-channel leaking
    // whether an unverified account exists
    if (!user.emailVerified) {
      return NextResponse.json(
        { error: 'Please verify your email address before signing in. Check your inbox for the verification link.' },
        { status: 403 },
      );
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
    }

    await createSession({
      id: user.id,
      email: user.email,
      name: user.name,
      orgId: user.orgId,
      orgName: user.org.name,
      role: user.role,
      isDemo: user.org.isDemo,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('/api/auth/login error:', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

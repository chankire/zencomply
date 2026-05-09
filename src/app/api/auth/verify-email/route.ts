export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get('token');
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';

  if (!token) {
    return NextResponse.redirect(`${appUrl}/login?error=invalid-token`);
  }

  try {
    const record = await prisma.emailVerificationToken.findUnique({
      where: { token },
      include: { user: true },
    });

    if (!record) {
      return NextResponse.redirect(`${appUrl}/login?error=invalid-token`);
    }

    if (record.expiresAt < new Date()) {
      await prisma.emailVerificationToken.delete({ where: { token } });
      return NextResponse.redirect(`${appUrl}/login?error=token-expired`);
    }

    // Mark user verified and delete token atomically
    await prisma.$transaction([
      prisma.user.update({ where: { id: record.userId }, data: { emailVerified: true } }),
      prisma.emailVerificationToken.delete({ where: { token } }),
    ]);

    return NextResponse.redirect(`${appUrl}/login?verified=1`);
  } catch (err) {
    console.error('/api/auth/verify-email error:', err);
    return NextResponse.redirect(`${appUrl}/login?error=server-error`);
  }
}

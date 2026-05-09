export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { sendVerificationEmail } from '@/lib/email';
import bcrypt from 'bcryptjs';
import { randomBytes } from 'crypto';

export async function POST(req: NextRequest) {
  try {
    const { name, email, password, orgName } = await req.json() as {
      name?: string;
      email?: string;
      password?: string;
      orgName?: string;
    };

    if (!name || !email || !password) {
      return NextResponse.json(
        { error: 'Name, email and password are required' },
        { status: 400 },
      );
    }
    if (name.trim().length > 200) {
      return NextResponse.json({ error: 'Name is too long' }, { status: 400 });
    }
    if (email.trim().length > 254) {
      return NextResponse.json({ error: 'Email address is too long' }, { status: 400 });
    }
    if (orgName && orgName.trim().length > 200) {
      return NextResponse.json({ error: 'Organisation name is too long' }, { status: 400 });
    }
    if (password.length < 8) {
      return NextResponse.json(
        { error: 'Password must be at least 8 characters' },
        { status: 400 },
      );
    }

    const emailNorm = email.trim().toLowerCase();

    // Reject if user already exists
    const existing = await prisma.user.findUnique({ where: { email: emailNorm } });
    if (existing) {
      return NextResponse.json(
        { error: 'An account with this email already exists' },
        { status: 409 },
      );
    }

    // Find or create the organisation from the email domain
    const domain = emailNorm.split('@')[1];
    let org = await prisma.organisation.findUnique({ where: { domain } });
    if (!org) {
      org = await prisma.organisation.create({
        data: {
          name: orgName?.trim() || domain,
          domain,
          isDemo: false,
        },
      });
    }

    // Create user (unverified)
    const passwordHash = await bcrypt.hash(password, 12);
    const user = await prisma.user.create({
      data: {
        email: emailNorm,
        name: name.trim(),
        passwordHash,
        role: 'user',
        emailVerified: false,
        orgId: org.id,
      },
    });

    // Create 24-hour verification token
    const token = randomBytes(32).toString('hex');
    await prisma.emailVerificationToken.create({
      data: {
        userId: user.id,
        token,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
    });

    // Send verification email (non-blocking — log error but don't fail)
    try {
      await sendVerificationEmail(emailNorm, name.trim(), token);
    } catch (emailErr) {
      console.error('Failed to send verification email:', emailErr);
      // Don't return an error to user — account is created, they can request resend
    }

    return NextResponse.json({
      ok: true,
      message: 'Account created. Check your email to verify your address.',
    });
  } catch (err) {
    console.error('/api/auth/signup error:', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

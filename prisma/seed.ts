/**
 * Prisma seed script — creates the demo organisation, admin user,
 * and pre-verified Right at Home pilot account.
 *
 * Run: npx prisma db seed
 * (or via: npm run db:seed)
 */

// Load .env before anything else
// eslint-disable-next-line @typescript-eslint/no-require-imports
require('dotenv').config();

import { PrismaClient } from '@prisma/client';
import { PrismaNeon } from '@prisma/adapter-neon';
import { neonConfig } from '@neondatabase/serverless';
import bcrypt from 'bcryptjs';

// ws is required for Neon serverless adapter in Node.js (non-edge) environments
// eslint-disable-next-line @typescript-eslint/no-require-imports
neonConfig.webSocketConstructor = require('ws');

const connectionString = process.env.DATABASE_URL ?? '';
const adapter = new PrismaNeon({ connectionString });
const prisma = new PrismaClient({ adapter } as ConstructorParameters<typeof PrismaClient>[0]);

async function main() {
  console.log('🌱 Seeding ZenComplyAI database...');

  // ── Demo Organisation ──────────────────────────────────────────────────────
  const demoOrg = await prisma.organisation.upsert({
    where: { id: 'demo-org-zencomplyai' },
    create: {
      id: 'demo-org-zencomplyai',
      name: 'ZenComplyAI Demo',
      isDemo: true,
    },
    update: { name: 'ZenComplyAI Demo', isDemo: true },
  });
  console.log(`✓ Demo org: ${demoOrg.name} (${demoOrg.id})`);

  // ── Demo Admin User (pre-verified — migration account) ────────────────────
  const adminHash = await bcrypt.hash('ZenComply2025', 12);

  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@zencomplyai.com' },
    create: {
      email: 'admin@zencomplyai.com',
      name: 'ZenComplyAI Admin',
      passwordHash: adminHash,
      role: 'admin',
      emailVerified: true,   // pre-verified: migration account
      orgId: demoOrg.id,
    },
    update: {
      passwordHash: adminHash,
      role: 'admin',
      emailVerified: true,
      orgId: demoOrg.id,
    },
  });
  console.log(`✓ Admin user: ${adminUser.email} (verified)`);

  // ── Right at Home Organisation ─────────────────────────────────────────────
  const rahOrg = await prisma.organisation.upsert({
    where: { domain: 'rightathome.ie' },
    create: {
      name: 'Right at Home Ireland',
      domain: 'rightathome.ie',
      isDemo: false,
    },
    update: { name: 'Right at Home Ireland', domain: 'rightathome.ie' },
  });
  console.log(`✓ RAH org: ${rahOrg.name} (${rahOrg.id})`);

  // lfaloon@rightathome.ie will self-register and go through email verification.

  // ── Test Organisation ─────────────────────────────────────────────────────
  const testOrg = await prisma.organisation.upsert({
    where: { domain: 'testco.com' },
    create: {
      name: 'TestCo',
      domain: 'testco.com',
      isDemo: true,
    },
    update: { name: 'TestCo', domain: 'testco.com' },
  });
  console.log(`✓ Test org: ${testOrg.name} (${testOrg.id})`);

  // ── Test User (pre-verified) ───────────────────────────────────────────────
  const testHash = await bcrypt.hash('ZenComply2025', 12);

  const testUser = await prisma.user.upsert({
    where: { email: 'test@testco.com' },
    create: {
      email: 'test@testco.com',
      name: 'Test User',
      passwordHash: testHash,
      role: 'admin',
      emailVerified: true,
      orgId: testOrg.id,
    },
    update: {
      passwordHash: testHash,
      role: 'admin',
      emailVerified: true,
      orgId: testOrg.id,
    },
  });
  console.log(`✓ Test user: ${testUser.email} (verified)`);

  console.log('\n✅ Seed complete.');
  console.log('   Demo login  → admin@zencomplyai.com / ZenComply2025');
  console.log('   Test login  → test@testco.com / ZenComply2025');
  console.log('   RAH         → lfaloon@rightathome.ie must self-register (email verification required)');
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

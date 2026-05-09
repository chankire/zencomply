/**
 * Prisma seed script — creates the demo organisation and admin user.
 *
 * Run: npx prisma db seed
 * (or via: npm run db:seed)
 */

import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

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

  // ── Demo Admin User ────────────────────────────────────────────────────────
  const passwordHash = await bcrypt.hash('ZenComply2025', 12);

  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@zencomplyai.com' },
    create: {
      email: 'admin@zencomplyai.com',
      name: 'ZenComplyAI Admin',
      passwordHash,
      role: 'admin',
      orgId: demoOrg.id,
    },
    update: { passwordHash, role: 'admin', orgId: demoOrg.id },
  });
  console.log(`✓ Admin user: ${adminUser.email}`);

  console.log('\n✅ Seed complete.');
  console.log('   Demo login → admin@zencomplyai.com / ZenComply2025');
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

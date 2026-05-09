/**
 * Prisma client singleton using Neon serverless adapter (required by Prisma v7).
 *
 * PrismaNeon is lazy — it does not open a real connection until the first query
 * is executed, so this module is safe to import at build time even when
 * DATABASE_URL is not yet configured.
 */

import { PrismaNeon } from '@prisma/adapter-neon';
import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };

function createPrismaClient(): PrismaClient {
  const connectionString = process.env.DATABASE_URL ?? 'postgresql://placeholder:placeholder@placeholder/placeholder';
  const adapter = new PrismaNeon({ connectionString });
  return new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;

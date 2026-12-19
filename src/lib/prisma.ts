import { PrismaClient } from '@prisma/client';

// Vercel Functions should use the managed database's pooled URL.
// DIRECT_URL is reserved for Prisma CLI migrations via schema.prisma.
const runtimeUrl = process.env.DATABASE_URL_POOLED || process.env.DATABASE_URL;

export const prisma = new PrismaClient({
  datasources: { db: { url: runtimeUrl } },
  log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
});

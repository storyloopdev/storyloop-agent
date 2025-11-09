import { PrismaClient } from '@prisma/client'

import { sharedEnv } from '@shared/env'

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient
}

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    datasourceUrl: sharedEnv.databaseUrl,
  })

if (sharedEnv.nodeEnv !== 'production') {
  globalForPrisma.prisma = prisma
}


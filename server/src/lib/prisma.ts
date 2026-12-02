import { PrismaClient } from '@prisma/client'

// One shared client for the whole server process.
export const prisma = new PrismaClient()

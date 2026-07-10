import { PrismaMariaDb } from '@prisma/adapter-mariadb'
import { PrismaClient } from '../generated/prisma/client'
import { envConfig } from '../config/env'

class PrismaService extends PrismaClient {
  constructor() {
    const adapter = new PrismaMariaDb(envConfig.DATABASE_URL)
    super({ adapter })
  }

  async connect(): Promise<void> {
    await this.$connect()
  }

  async disconnect(): Promise<void> {
    await this.$disconnect()
  }
}

export const prisma = new PrismaService()

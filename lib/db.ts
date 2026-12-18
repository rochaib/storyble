import { neon } from '@neondatabase/serverless'
import { configureLocalNeonProxy } from './neon-local'

const databaseUrl = process.env.DATABASE_URL ?? process.env.storage_DATABASE_URL

if (!databaseUrl) {
  throw new Error('DATABASE_URL or storage_DATABASE_URL environment variable is required')
}

configureLocalNeonProxy()

export const sql = neon(databaseUrl)

import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema.ts';
import { createMockDb } from './mock-db.ts';

declare global {
  var _postgresPool: Pool | undefined;
  var _mockDb: ReturnType<typeof createMockDb> | undefined;
}

const hasCloudSqlConfig = Boolean(
  process.env.SQL_HOST && process.env.SQL_USER && process.env.SQL_DB_NAME
);

export const createPool = () => {
  if (!global._postgresPool) {
    global._postgresPool = new Pool({
      host: process.env.SQL_HOST,
      user: process.env.SQL_USER,
      password: process.env.SQL_PASSWORD,
      database: process.env.SQL_DB_NAME,
      max: 10,
      connectionTimeoutMillis: 15000,
    });

    global._postgresPool.on('error', (err) => {
      console.error('Unexpected error on idle SQL pool client:', err);
    });
  }
  return global._postgresPool;
};

let dbInstance: NodePgDatabase<typeof schema>;

if (hasCloudSqlConfig) {
  const pool = createPool();
  dbInstance = drizzle(pool, { schema });
} else {
  console.warn('[AI Studio] Cloud SQL not configured — using in-memory database mock');
  if (!global._mockDb) {
    global._mockDb = createMockDb();
  }
  dbInstance = global._mockDb as unknown as NodePgDatabase<typeof schema>;
}

export const db = dbInstance;


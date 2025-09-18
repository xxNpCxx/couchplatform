import { PgClient } from './pgClient';
import { env } from '../../config';

export const pg = new PgClient({
  connectionString: env.DATABASE_URL,
  ssl: env.NODE_ENV === 'production' ? { rejectUnauthorized: false } as any : false as any,
  max: env.DB_POOL_SIZE,
  idleTimeoutMillis: env.DB_IDLE_TIMEOUT,
  connectionTimeoutMillis: env.DB_CONNECTION_TIMEOUT
});



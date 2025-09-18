import { Pool, PoolConfig, QueryResult, QueryResultRow } from 'pg';

export class PgClient {
  private pool: Pool;

  constructor(config: PoolConfig & { connectionString?: string }) {
    this.pool = new Pool(config);
    this.pool.on('error', (err) => {
      // eslint-disable-next-line no-console
      console.error('Unexpected PG error on idle client', err);
    });
  }

  async query<T extends QueryResultRow = QueryResultRow>(text: string, params?: unknown[]): Promise<QueryResult<T>> {
    const start = Date.now();
    try {
      const res = await this.pool.query<T>(text, params as any);
      const duration = Date.now() - start;
      // eslint-disable-next-line no-console
      console.log('pg.query', { durationMs: duration, rows: res.rowCount });
      return res;
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error('pg.query error', error);
      throw error;
    }
  }

  async getClient() {
    const client = await this.pool.connect();
    return client;
  }

  async close(): Promise<void> {
    await this.pool.end();
  }
}



import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { Pool, PoolClient, QueryResultRow, types } from 'pg';
import { loadEnv } from '../common/env';

// NUMERIC y BIGINT llegan como número (precisión suficiente para importes de este sistema)
types.setTypeParser(1700, (v) => parseFloat(v));
types.setTypeParser(20, (v) => parseInt(v, 10));

export function createPool(): Pool {
  loadEnv();
  return new Pool({
    host: process.env.DB_HOST ?? 'localhost',
    port: Number(process.env.DB_PORT ?? 5433),
    user: process.env.DB_USER ?? 'supermarket',
    password: process.env.DB_PASSWORD ?? 'supermarket_dev',
    database: process.env.DB_NAME ?? 'supermarket',
    max: 10,
  });
}

@Injectable()
export class DatabaseService implements OnModuleDestroy {
  private readonly pool = createPool();

  /** Consulta parametrizada ($1, $2...). Nunca concatenar valores del usuario. */
  async query<T extends QueryResultRow = any>(sql: string, params: unknown[] = []): Promise<T[]> {
    const res = await this.pool.query<T>(sql, params as any[]);
    return res.rows;
  }

  async queryOne<T extends QueryResultRow = any>(sql: string, params: unknown[] = []): Promise<T | null> {
    return (await this.query<T>(sql, params))[0] ?? null;
  }

  /** Ejecuta `work` dentro de una transacción; hace ROLLBACK ante cualquier error. */
  async transaction<T>(work: (client: PoolClient) => Promise<T>): Promise<T> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const result = await work(client);
      await client.query('COMMIT');
      return result;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  onModuleDestroy() {
    return this.pool.end();
  }
}

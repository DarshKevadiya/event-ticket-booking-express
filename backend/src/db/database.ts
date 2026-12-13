import pg from 'pg';

/** Anything that can run a query: the pool, or a client inside a transaction. */
export type Queryable = Pick<pg.Pool | pg.PoolClient, 'query'>;

// PostgreSQL returns NUMERIC as a string. Our prices have two decimals and stay far
// below the range where a JavaScript number would lose a cent.
pg.types.setTypeParser(pg.types.builtins.NUMERIC, Number);

export function createPool(connectionString: string): pg.Pool {
  const pool = new pg.Pool({ connectionString });
  // Hosted databases close idle connections. The pool replaces them by itself, but Node.js
  // would end the process if nothing listened for the error.
  pool.on('error', (error) => console.error('Idle database connection lost:', error.message));
  return pool;
}

/** Runs `work` in a transaction: commits if it resolves, rolls back if it throws. */
export async function withTransaction<T>(
  pool: pg.Pool,
  work: (client: pg.PoolClient) => Promise<T>,
): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

/** True when `error` is PostgreSQL reporting a duplicate value for `constraint`. */
export function isUniqueViolation(error: unknown, constraint: string): boolean {
  return (
    error instanceof pg.DatabaseError &&
    error.code === '23505' &&
    error.constraint === constraint
  );
}

export interface QueryResult<Row> {
  readonly rows: readonly Row[];
  readonly rowCount: number | null;
}

export interface PgConnection {
  query<Row extends Record<string, unknown> = Record<string, unknown>>(
    statement: string,
    values?: readonly unknown[],
  ): Promise<QueryResult<Row>>;
  release(): void;
}

export interface PgPool {
  connect(): Promise<PgConnection>;
}

export async function withPostgresTransaction<T>(
  pool: PgPool,
  operation: (connection: PgConnection) => Promise<T>,
): Promise<T> {
  const connection = await pool.connect();
  try {
    await connection.query("BEGIN");
    try {
      const result = await operation(connection);
      await connection.query("COMMIT");
      return result;
    } catch (error) {
      try {
        await connection.query("ROLLBACK");
      } catch (rollbackError) {
        throw new AggregateError([error, rollbackError], "Falha na transação e no rollback PostgreSQL.");
      }
      throw error;
    }
  } finally {
    connection.release();
  }
}

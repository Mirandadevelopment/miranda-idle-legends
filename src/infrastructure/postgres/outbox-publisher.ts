import type { Pool } from "pg";

export interface OutboxMessage {
  readonly id: string;
  readonly eventType: string;
  readonly aggregateId: string;
  readonly idempotencyKey: string;
  readonly payload: Record<string, unknown>;
  readonly createdAtMs: number;
}

export class PostgresOutboxPublisher {
  constructor(private readonly pool: Pool) {}

  async publishNext(limit = 100): Promise<readonly OutboxMessage[]> {
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      const result = await client.query(
        `SELECT id, event_type, aggregate_id, idempotency_key, payload, created_at_ms
         FROM domain_outbox
         WHERE published_at_ms IS NULL
         ORDER BY created_at_ms, id
         LIMIT $1
         FOR UPDATE SKIP LOCKED`,
        [limit],
      );
      const messages = result.rows.map((row) => ({
        id: String(row.id),
        eventType: String(row.event_type),
        aggregateId: String(row.aggregate_id),
        idempotencyKey: String(row.idempotency_key),
        payload: row.payload as Record<string, unknown>,
        createdAtMs: Number(row.created_at_ms),
      }));
      for (const message of messages) {
        await client.query("UPDATE domain_outbox SET published_at_ms = $1 WHERE id = $2", [Date.now(), message.id]);
      }
      await client.query("COMMIT");
      return messages;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }
}

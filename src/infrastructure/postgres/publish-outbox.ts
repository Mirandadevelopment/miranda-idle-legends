import pg from "pg";
import { PostgresOutboxPublisher } from "./outbox-publisher.ts";

const { Pool } = pg;

async function main(): Promise<void> {
  const databaseUrl = process.env["DATABASE_URL"];
  if (!databaseUrl) throw new Error("DATABASE_URL is required.");
  const pool = new Pool({ connectionString: databaseUrl });
  try {
    const publisher = new PostgresOutboxPublisher(pool);
    const messages = await publisher.publishNext();
    for (const message of messages) {
      console.log(JSON.stringify({
        eventType: message.eventType,
        aggregateId: message.aggregateId,
        idempotencyKey: message.idempotencyKey,
        payload: message.payload,
      }));
    }
  } finally {
    await pool.end();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});

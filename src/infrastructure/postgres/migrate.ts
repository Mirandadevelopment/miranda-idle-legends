import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import pg from "pg";

const { Pool } = pg;

async function main(): Promise<void> {
  const databaseUrl = process.env["DATABASE_URL"];
  if (!databaseUrl) throw new Error("DATABASE_URL is required.");
  const pool = new Pool({ connectionString: databaseUrl });
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        name TEXT PRIMARY KEY,
        applied_at_ms BIGINT NOT NULL
      )
    `);
    const migrationDirectory = join(process.cwd(), "db", "migrations");
    const names = (await readdir(migrationDirectory))
      .filter((name) => name.endsWith(".sql"))
      .sort();
    for (const name of names) {
      const existing = await client.query(
        "SELECT 1 FROM schema_migrations WHERE name = $1",
        [name],
      );
      if (existing.rowCount === 1) continue;
      const sql = await readFile(join(migrationDirectory, name), "utf8");
      await client.query(sql);
      await client.query(
        "INSERT INTO schema_migrations (name, applied_at_ms) VALUES ($1, $2)",
        [name, Date.now()],
      );
      console.log(`Applied ${name}`);
    }
    const seedDirectory = join(process.cwd(), "db", "seeds");
    let seedNames: readonly string[] = [];
    try {
      seedNames = (await readdir(seedDirectory))
        .filter((name) => name.endsWith(".sql"))
        .sort();
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    }
    for (const name of seedNames) {
      const sql = await readFile(join(seedDirectory, name), "utf8");
      await client.query(sql);
      console.log(`Applied seed ${name}`);
    }
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});

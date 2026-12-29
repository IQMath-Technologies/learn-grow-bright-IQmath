import { getTableConfig, MySqlTable } from "drizzle-orm/mysql-core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { MIGRATIONS, runMigrations } from "@/server/migrations";
import * as platformSchema from "@/server/platform-schema";
import * as adminSchema from "@/server/schema";
import { openTestDatabase } from "@/server/test/database";

let test: Awaited<ReturnType<typeof openTestDatabase>>;
beforeAll(async () => {
  test = await openTestDatabase();
});
afterAll(() => test.close());

describe("migrations", () => {
  it("build an empty database, and change nothing the second time", async () => {
    expect(test.applied).toEqual(MIGRATIONS.map((migration) => migration.id));
    expect(await runMigrations(test.pool)).toEqual([]);
  });

  it("can be repeated after a run that stopped before it was recorded", async () => {
    await test.pool.query("DELETE FROM schema_migrations");
    expect(await runMigrations(test.pool)).toHaveLength(MIGRATIONS.length);
  });

  it("create every column the code reads, with the same rules about empty values", async () => {
    const [rows] = await test.pool.query<import("mysql2").RowDataPacket[]>(
      "SELECT table_name AS t, column_name AS c, is_nullable AS n FROM information_schema.columns WHERE table_schema = DATABASE()",
    );
    const real = new Set(rows.map((row) => `${String(row["t"])}.${String(row["c"])} ${row["n"] === "YES" ? "null" : "not null"}`));
    const tables = Object.values({ ...adminSchema, ...platformSchema }).filter((value) => value instanceof MySqlTable);
    expect(tables.length).toBeGreaterThan(25);
    const missing = tables.flatMap((table) => {
      const config = getTableConfig(table);
      return config.columns
        .map((column) => `${config.name}.${column.name} ${column.notNull || column.primary ? "not null" : "null"}`)
        .filter((entry) => !real.has(entry));
    });
    expect(missing).toEqual([]);
  });
});

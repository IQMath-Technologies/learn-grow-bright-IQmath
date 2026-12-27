import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { createDB } from "mysql-memory-server";

const port = 3307;
const db = await createDB({
  port,
  dbName: "iqmath",
  username: "root",
  downloadBinaryOnce: true,
});

mkdirSync(resolve(process.cwd(), ".local"), { recursive: true });
writeFileSync(
  resolve(process.cwd(), ".local/mysql.json"),
  JSON.stringify(
    {
      host: "127.0.0.1",
      port: db.port,
      user: db.username,
      password: "",
      database: db.dbName,
    },
    null,
    2,
  ),
);

console.log(`Local MySQL fallback is running on 127.0.0.1:${db.port}/${db.dbName}`);
console.log("Use this only until TiDB Cloud keys are added. Press Ctrl+C to stop.");

const stop = async () => {
  await db.stop();
  process.exit(0);
};

process.on("SIGINT", () => {
  void stop();
});
process.on("SIGTERM", () => {
  void stop();
});

await new Promise(() => undefined);

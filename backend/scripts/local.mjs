import { spawn } from "node:child_process";

// Starts the local database and then the site, in one terminal. Ctrl+C stops both.

const database = spawn(process.execPath, ["backend/scripts/local-db.mjs"], { stdio: ["ignore", "pipe", "inherit"] });
let site = null;

console.log("Starting the local database. The first time, it downloads MySQL, which can take a few minutes.");

database.stdout.on("data", (chunk) => {
  process.stdout.write(chunk);
  if (site || !String(chunk).includes("is running")) return;
  site = spawn(process.execPath, ["node_modules/vite/bin/vite.js", "dev"], { stdio: "inherit" });
  site.on("exit", () => database.kill("SIGTERM"));
});

database.on("exit", (code) => {
  site?.kill("SIGTERM");
  process.exitCode = code ?? 0;
});

// Ctrl+C reaches the children by itself. This keeps the parent alive until they are done.
process.on("SIGINT", () => undefined);
process.on("SIGTERM", () => database.kill("SIGTERM"));

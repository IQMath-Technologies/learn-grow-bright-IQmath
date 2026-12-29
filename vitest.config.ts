import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "node:path";

const alias = { "@": path.resolve(import.meta.dirname, "./src") };
const databaseTests = "src/**/*.db.test.ts";

export default defineConfig({
  test: {
    projects: [
      {
        plugins: [react()],
        resolve: { alias },
        test: {
          name: "unit",
          environment: "jsdom",
          globals: true,
          setupFiles: ["./src/test/setup.ts"],
          include: ["src/**/*.{test,spec}.{ts,tsx}"],
          exclude: [databaseTests],
        },
      },
      {
        // Needs a running database: `npm run db:local`, or the TIDB_* settings.
        resolve: { alias },
        test: {
          name: "db",
          environment: "node",
          include: [databaseTests],
          testTimeout: 30_000,
          hookTimeout: 60_000,
        },
      },
    ],
  },
});

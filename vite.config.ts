import { existsSync } from "node:fs";
import { resolve } from "node:path";

import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";
import { defineConfig } from "vite";
import tsConfigPaths from "vite-tsconfig-paths";

// Vite only hands VITE_ settings from .env to the page. The server reads the rest from here.
const envPath = resolve(import.meta.dirname, ".env");
if (existsSync(envPath)) process.loadEnvFile(envPath);

export default defineConfig(({ command }) => ({
  server: {
    port: 8080,
    strictPort: true,
    // Local emails and files are written here, and must not reload every open page.
    watch: { ignored: ["**/.local/**"] },
  },
  plugins: [
    tailwindcss(),
    tsConfigPaths({ projects: ["./tsconfig.json"] }),
    tanstackStart({
      server: { entry: "server" },
      importProtection: {
        behavior: "error",
        client: {
          files: ["**/server/**"],
          specifiers: ["server-only"],
        },
      },
    }),
    ...(command === "build" ? [nitro({ defaultPreset: "node-server" })] : []),
    viteReact(),
  ],
}));

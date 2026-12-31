import { existsSync } from "node:fs";

import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";
import { defineConfig } from "vite";
import tsConfigPaths from "vite-tsconfig-paths";

// Vite only hands VITE_ settings from .env to the page. The server reads the rest from here.
if (existsSync(".env")) process.loadEnvFile(".env");

export default defineConfig(({ command }) => ({
  publicDir: "frontend/public",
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
      srcDirectory: "frontend/src",
      server: { entry: "server" },
      importProtection: {
        behavior: "error",
        client: {
          files: ["**/backend/**"],
          specifiers: ["server-only"],
        },
      },
    }),
    ...(command === "build" ? [nitro({ defaultPreset: "node-server", publicAssets: [{ dir: "frontend/public", maxAge: 0 }] })] : []),
    viteReact(),
  ],
}));

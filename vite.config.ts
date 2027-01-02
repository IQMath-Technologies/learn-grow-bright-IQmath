import { existsSync } from "node:fs";
import { resolve } from "node:path";

import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";
import { defineConfig, type Plugin } from "vite";
import tsConfigPaths from "vite-tsconfig-paths";

// Vite only hands VITE_ settings from .env to the page. The server reads the rest from here.
if (existsSync(".env")) process.loadEnvFile(".env");

/**
 * For `npm run build:frontend`: leaves every backend file out of the build, and makes pages ask the
 * backend server instead of running server functions themselves.
 */
function withoutBackend(): Plugin {
  const backend = resolve(import.meta.dirname, "backend/src");
  return {
    name: "without-backend",
    enforce: "pre",
    resolveId(id) {
      if (id === "@tanstack/react-start/ssr-rpc") {
        return resolve(import.meta.dirname, "frontend/src/lib/backend-ssr-rpc.ts");
      }
      return null;
    },
    load(id) {
      if (!id.startsWith(backend)) return null;
      return {
        code: 'throw new Error("This runs on the backend server.");',
        syntheticNamedExports: true,
      };
    },
  };
}

/** Builds without the backend: one for a Node.js server, one for Cloudflare Workers. */
function isFrontendOnly(mode: string) {
  return mode === "frontend" || mode === "cloudflare";
}

export default defineConfig(({ command, mode }) => ({
  publicDir: "frontend/public",
  server: {
    port: 8080,
    strictPort: true,
    // Local emails and files are written here, and must not reload every open page.
    watch: { ignored: ["**/.local/**"] },
  },
  plugins: [
    ...(isFrontendOnly(mode) ? [withoutBackend()] : []),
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
    ...(command === "build"
      ? [
          nitro({
            ...(mode === "cloudflare"
              ? {
                  preset: "cloudflare_module",
                  compatibilityDate: "2026-12-01",
                  output: { dir: ".output-cloudflare" },
                  cloudflare: { wrangler: { name: "iqmath-frontend", keep_vars: true } },
                }
              : { defaultPreset: "node-server" }),
            publicAssets: [{ dir: "frontend/public", maxAge: 0 }],
            ...(mode === "frontend" ? { output: { dir: ".output-frontend" } } : {}),
          }),
        ]
      : []),
    viteReact(),
  ],
}));

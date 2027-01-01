// Starts the site as the backend server only. See "Two servers" in README.md.
process.env.APP_PART = "backend";
await import("../../.output/server/index.mjs");

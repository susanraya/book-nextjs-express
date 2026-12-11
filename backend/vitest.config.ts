import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    // Every test runs on an empty in-memory PostgreSQL of its own (tests/setup.ts), never
    // on a database a DATABASE_URL names, which every test file would share.
    env: { DATABASE_URL: "" },
    setupFiles: ["tests/setup.ts"],
    include: ["tests/**/*.test.ts", "src/**/*.test.ts"],
    coverage: { include: ["src/**/*.ts"], exclude: ["src/main.ts"] },
  },
});

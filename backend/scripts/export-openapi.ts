/**
 * Writes the API's OpenAPI document, the source of the frontend's typed API client.
 *
 * Run from backend/: `npm run openapi -- ../frontend/src/api/openapi.json`. The
 * frontend's `npm run gen:api` runs it, then generates src/api/schema.ts from the file.
 * Building the app registers every route; it opens no database connection.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

import { createApp } from "../src/app.js";
import { openApiDocument } from "../src/openapi.js";

const output = process.argv[2];
if (!output) {
  console.error("Usage: npm run openapi -- <output.json>");
  process.exit(2);
}
createApp();
mkdirSync(dirname(output), { recursive: true });
writeFileSync(output, JSON.stringify(openApiDocument(), null, 2) + "\n");
console.log(`Wrote ${output}`);

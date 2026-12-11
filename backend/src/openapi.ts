/**
 * The API's OpenAPI document, the source of the frontend's typed API client.
 *
 * Every route registers its path here, with the zod schemas that check its input and
 * describe its output. `scripts/export-openapi.ts` writes the document.
 */
import {
  extendZodWithOpenApi,
  OpenAPIRegistry,
  OpenApiGeneratorV31,
} from "@asteasolutions/zod-to-openapi";
import { z } from "zod";

extendZodWithOpenApi(z);

export const registry = new OpenAPIRegistry();

/** What a stub answers until a ticket gives its route its own response schema. */
export const stubResponses = {
  200: {
    description: "Not implemented yet",
    content: { "application/json": { schema: z.record(z.string(), z.string()) } },
  },
};

export function openApiDocument() {
  return new OpenApiGeneratorV31(registry.definitions).generateDocument({
    openapi: "3.1.0",
    info: { title: "book nextjs express", version: "1.0.0" },
  });
}

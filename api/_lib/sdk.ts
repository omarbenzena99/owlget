// Minimal stand-in for `@hatch/space-sdk`'s action surface, so the
// Owlget action definitions (ported verbatim from the Muse app's
// `server/src/actions.ts`) run on Vercel Functions unchanged.
//
// What the Muse runtime provided and this module reproduces:
//   • `z` — plain Zod (the SDK re-exports it).
//   • `defineAction({ description, request, response, handler, … })` —
//     here it simply returns the definition; `api/actions.ts` does the
//     request validation and dispatch the Muse runtime used to do.
//   • `Ctx` — the handler context type. The real object is built by
//     `./runtime.ts` (Postgres via DATABASE_URL, Gemini/Groq inference,
//     Tavily web search, process.env for the privileged readEnv call).
//   • `ActionsModule` — the shape the exported Actions map satisfies.

import { z } from "zod";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";

export { z };

export interface InferenceImage {
  dataBase64: string;
  mimeType: "image/jpeg" | "image/png";
  filename?: string;
  caption?: string;
}

export interface InferenceOptions<T = unknown> {
  schema: z.ZodType<T>;
  system?: string;
  images?: InferenceImage[];
  timeout_secs?: number;
}

export interface WebSearchResultItem {
  title: string;
  url?: string;
  source?: string;
  snippet?: string;
}

export interface Ctx {
  /** Drizzle database bound to this deployment's Postgres schema. */
  db<TSchema extends Record<string, unknown> = Record<string, unknown>>(): NodePgDatabase<TSchema>;
  /** The Muse runtime pushed query invalidations to the client; on
   *  Vercel the client refetches after its own mutations, so this is a
   *  deliberate no-op kept for source parity. */
  invalidateQueries(..._keys: unknown[]): void;
  /** Listing photos: stored as data URLs in the settings table on
   *  Vercel (no blob store configured); getUrl returns the data URL. */
  blobs: {
    put(key: string, bytes: Uint8Array, opts?: { contentType?: string }): Promise<void>;
    getUrl(key: string): Promise<string | null>;
  };
  inference: {
    complete<T>(prompt: string, options: InferenceOptions<T>): Promise<T>;
  };
  tool: {
    web_search(
      query: string,
      options?: { count?: number },
    ): Promise<{ content: { results: WebSearchResultItem[] } }>;
  };
  /** Only the readEnv contract exists (see ./privileged.ts): it returns
   *  the requested environment variables from the host process. */
  executePrivileged(
    contract: unknown,
    args: { names: string[] },
  ): Promise<{ values: Record<string, string | null> }>;
}

export interface ActionDefinition<TReq extends z.ZodType = z.ZodType, TRes extends z.ZodType = z.ZodType> {
  description: string;
  request: TReq;
  response: TRes;
  privileged?: unknown[];
  handler: (ctx: Ctx, args: z.infer<TReq>) => Promise<z.infer<TRes>>;
}

export function defineAction<TReq extends z.ZodType, TRes extends z.ZodType>(
  def: ActionDefinition<TReq, TRes>,
): ActionDefinition<TReq, TRes> {
  return def;
}

export type ActionsModule = Record<string, ActionDefinition>;

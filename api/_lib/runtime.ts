// The Owlget action context for Vercel Functions — the replacement for
// the Muse runtime's `ctx`:
//
//   • ctx.db()               → Drizzle over Postgres (DATABASE_URL)
//   • ctx.inference.complete → Gemini (GEMINI_API_KEY / GOOGLE_API_KEY),
//                              Groq as fallback (GROQ_API_KEY). This is
//                              only the fallback brain: most action code
//                              first tries the provider helpers with the
//                              same env keys, exactly as in the Muse app.
//   • ctx.tool.web_search    → Tavily (TAVILY_API_KEY), the same search
//                              the Muse app's built-in search stood in
//                              for. Throws when unconfigured; callers
//                              already treat that as "search unavailable"
//                              and degrade honestly.
//   • ctx.executePrivileged  → process.env reads for the readEnv
//                              contract (see ./privileged.ts).
//   • ctx.invalidateQueries  → no-op (the client refetches after its
//                              own mutations on this deployment).
//
// All keys are read from the server environment ONLY. Nothing here ever
// returns a key to the client.

import { z } from "zod";
import { getDb } from "./db.js";
import * as schema from "./schema.js";
import { eq } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import type { Ctx, InferenceOptions } from "./sdk.js";

function envKey(...names: string[]): string | null {
  for (const name of names) {
    const v = process.env[name];
    if (typeof v === "string" && v.trim().length >= 8) return v.trim();
  }
  return null;
}

function isStringSchema(schema: z.ZodType): boolean {
  const s = schema as unknown as { def?: { type?: string }; _zod?: { def?: { type?: string } } };
  const t = s.def?.type ?? s._zod?.def?.type;
  return t === "string";
}

function stripFences(text: string): string {
  const t = text.trim();
  if (t.startsWith("```")) {
    return t.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
  }
  return t;
}

async function geminiGenerate(
  apiKey: string,
  prompt: string,
  opts: { system?: string; json: boolean; images?: InferenceOptions["images"]; timeoutMs: number },
): Promise<string> {
  const parts: Record<string, unknown>[] = [{ text: prompt }];
  for (const img of opts.images ?? []) {
    parts.push({ inline_data: { mime_type: img.mimeType, data: img.dataBase64 } });
  }
  const body: Record<string, unknown> = {
    contents: [{ role: "user", parts }],
    generationConfig: opts.json ? { responseMimeType: "application/json" } : {},
  };
  if (opts.system) body.systemInstruction = { parts: [{ text: opts.system }] };
  const res = await fetch(
    "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent",
    {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(opts.timeoutMs),
    },
  );
  if (!res.ok) throw new Error(`Gemini request failed (${res.status})`);
  const data = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  const text = (data.candidates?.[0]?.content?.parts ?? [])
    .map((p) => p.text ?? "")
    .join("")
    .trim();
  if (!text) throw new Error("Gemini returned an empty response");
  return text;
}

async function groqGenerate(
  apiKey: string,
  prompt: string,
  opts: { system?: string; json: boolean; timeoutMs: number },
): Promise<string> {
  const messages: { role: string; content: string }[] = [];
  if (opts.system) messages.push({ role: "system", content: opts.system });
  messages.push({ role: "user", content: prompt });
  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model: "openai/gpt-oss-20b",
      messages,
      ...(opts.json ? { response_format: { type: "json_object" } } : {}),
    }),
    signal: AbortSignal.timeout(opts.timeoutMs),
  });
  if (!res.ok) throw new Error(`Groq request failed (${res.status})`);
  const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const text = (data.choices?.[0]?.message?.content ?? "").trim();
  if (!text) throw new Error("Groq returned an empty response");
  return text;
}

async function inferenceComplete<T>(prompt: string, options: InferenceOptions<T>): Promise<T> {
  const timeoutMs = Math.max(5, Math.min(options.timeout_secs ?? 60, 120)) * 1000;
  const geminiKey = envKey("GEMINI_API_KEY", "GOOGLE_API_KEY");
  const groqKey = envKey("GROQ_API_KEY");
  if (!geminiKey && !groqKey) {
    throw new Error(
      "AI is not configured on this deployment yet — set GEMINI_API_KEY (and optionally GROQ_API_KEY) in Vercel → Settings → Environment Variables.",
    );
  }

  if (isStringSchema(options.schema)) {
    if (geminiKey) {
      try {
        return (await geminiGenerate(geminiKey, prompt, { system: options.system, json: false, images: options.images, timeoutMs })) as T;
      } catch { /* fall through to Groq */ }
    }
    if (groqKey) return (await groqGenerate(groqKey, prompt, { system: options.system, json: false, timeoutMs })) as T;
    throw new Error("AI request failed on all configured providers.");
  }

  let jsonHint = "";
  try {
    jsonHint = `\n\nRespond with a single JSON value (no markdown, no commentary) matching this JSON schema:\n${JSON.stringify(z.toJSONSchema(options.schema))}`;
  } catch { /* schema conversion is a hint only; Zod validation below is authoritative */ }
  const fullPrompt = prompt + jsonHint;

  const attempts: (() => Promise<string>)[] = [];
  if (geminiKey) {
    attempts.push(() => geminiGenerate(geminiKey, fullPrompt, { system: options.system, json: true, images: options.images, timeoutMs }));
  }
  if (groqKey) {
    attempts.push(() => groqGenerate(groqKey, fullPrompt, { system: options.system, json: true, timeoutMs }));
  }
  let lastError: unknown = null;
  for (const attempt of attempts) {
    try {
      const raw = await attempt();
      const parsed: unknown = JSON.parse(stripFences(raw));
      const checked = options.schema.safeParse(parsed);
      if (checked.success) return checked.data as T;
      lastError = new Error("AI response did not match the expected shape");
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError instanceof Error ? lastError : new Error("AI request failed on all configured providers.");
}

async function webSearch(
  query: string,
  options?: { count?: number },
): Promise<{ content: { results: { title: string; url?: string; source?: string; snippet?: string }[] } }> {
  const key = envKey("TAVILY_API_KEY");
  if (!key) {
    throw new Error(
      "Web search is not configured on this deployment yet — set TAVILY_API_KEY in Vercel → Settings → Environment Variables.",
    );
  }
  const res = await fetch("https://api.tavily.com/search", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
    body: JSON.stringify({
      query,
      search_depth: "basic",
      max_results: Math.max(1, Math.min(options?.count ?? 8, 10)),
      include_answer: false,
    }),
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) throw new Error(`Tavily search failed (${res.status})`);
  const data = (await res.json()) as {
    results?: { title?: string; url?: string; content?: string }[];
  };
  return {
    content: {
      results: (data.results ?? []).map((r) => {
        let source: string | undefined;
        try {
          source = r.url ? new URL(r.url).hostname : undefined;
        } catch { /* keep undefined */ }
        return { title: r.title ?? "", url: r.url, source, snippet: r.content ?? "" };
      }),
    },
  };
}

export function createCtx(): Ctx {
  return {
    db: <TSchema extends Record<string, unknown>>() => getDb() as unknown as NodePgDatabase<TSchema>,
    invalidateQueries: () => { /* client refetches after its own mutations */ },
    blobs: {
      put: async (key, bytes, opts) => {
        const value = `data:${opts?.contentType ?? "application/octet-stream"};base64,${Buffer.from(bytes).toString("base64")}`;
        await getDb().insert(schema.settings).values({ key: `blob:${key}`, value }).onConflictDoUpdate({ target: schema.settings.key, set: { value } });
      },
      getUrl: async (key) => {
        const rows = await getDb().select().from(schema.settings).where(eq(schema.settings.key, `blob:${key}`));
        return rows[0]?.value ?? null;
      },
    },
    inference: { complete: inferenceComplete },
    tool: { web_search: webSearch },
    executePrivileged: async (_contract, args) => {
      // Same validation as the Muse host handler: only well-formed env
      // var names are ever read; values never leave the server except
      // inside action logic (masked before any client response).
      const values: Record<string, string | null> = {};
      for (const name of args.names) {
        if (!/^[A-Z][A-Z0-9_]*$/.test(name)) {
          values[name] = null;
          continue;
        }
        const v = process.env[name];
        values[name] = typeof v === "string" && v.trim().length > 0 ? v.trim() : null;
      }
      return { values };
    },
  };
}

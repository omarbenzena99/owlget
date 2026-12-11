// Owlget backend — the single Vercel Function behind the whole app.
//
// The client POSTs `{ action, args }` here; this dispatcher validates
// the args against the action's Zod request schema (the same schemas
// the Muse runtime enforced), runs the real handler from
// `./_lib/actions.ts` against Postgres (DATABASE_URL) with the
// deployment's env keys, and returns the handler's JSON result.
// Errors come back as `{ error: "<plain-language message>" }` with a
// 4xx/5xx status — the client surfaces that message next to the
// control that failed, never a stack trace.
//
// GET returns a secret-free health/config summary (booleans only),
// mirroring the app's own getProductionConfig action.
//
// Optional hardening: set OWLGET_REQUIRE_AUTH=1 in Vercel env to
// require a signed-in session for all data actions on this public
// deployment (auth actions stay open). Default off = the Muse app's
// behaviour, where anonymous calls use the owner scope and signed-in
// accounts are fully isolated from each other.

import { Actions } from "./_lib/actions.js";
import { createCtx } from "./_lib/runtime.js";
import { ensureSchema } from "./_lib/db.js";

export const config = { maxDuration: 60 };

// Actions reachable without a session when OWLGET_REQUIRE_AUTH=1.
// Public = auth entry points, public identifiers (OAuth client IDs,
// imprint), count-only waitlists and the two allowAnonymous status
// reads (empty scope when signed out). getProductionConfig is NOT
// public: owner-only env-presence booleans.
const PUBLIC_ACTIONS = new Set([
  "registerWithEmail",
  "signInWithEmail",
  "signInWithOAuthToken",
  "signOut",
  "getAccount",
  "getOAuthConfig",
  "getLegalDetails",
  "getAlertSetup",
  "getAccessInfo",
  "joinPremiumWaitlist",
  "getPremiumWaitlist",
  "joinCardWaitlist",
  "getCardWaitlist",
]);

interface VercelReq {
  method?: string;
  body?: unknown;
  on?: (event: string, cb: (chunk: Buffer) => void) => void;
  [key: string]: unknown;
}
interface VercelRes {
  status: (code: number) => VercelRes;
  json: (body: unknown) => void;
  setHeader?: (name: string, value: string) => void;
}

async function readBody(req: VercelReq): Promise<Record<string, unknown>> {
  if (req.body && typeof req.body === "object") return req.body as Record<string, unknown>;
  if (typeof req.body === "string" && req.body.length > 0) {
    return JSON.parse(req.body) as Record<string, unknown>;
  }
  // Fallback: read the raw stream (local/dev servers, tests).
  const chunks: Buffer[] = [];
  await new Promise<void>((resolve, reject) => {
    if (!req.on) return resolve();
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => resolve());
    req.on("error", reject);
  });
  if (chunks.length === 0) return {};
  return JSON.parse(Buffer.concat(chunks).toString("utf8")) as Record<string, unknown>;
}

function health() {
  const set = (name: string) => {
    const v = process.env[name];
    return typeof v === "string" && v.trim().length > 0;
  };
  return {
    ok: true,
    service: "owlget-actions",
    actions: Object.keys(Actions).length,
    database: set("DATABASE_URL"),
    envKeys: {
      gemini: set("GEMINI_API_KEY") || set("GOOGLE_API_KEY"),
      tavily: set("TAVILY_API_KEY"),
      groq: set("GROQ_API_KEY"),
      cartesia: set("CARTESIA_API_KEY"),
      elevenlabs: set("ELEVENLABS_API_KEY"),
    },
    authSecretSet: set("AUTH_SECRET"),
    requireAuth: process.env.OWLGET_REQUIRE_AUTH === "1",
  };
}

export default async function handler(req: VercelReq, res: VercelRes): Promise<void> {
  try {
    if (req.method === "GET") {
      res.status(200).json(health());
      return;
    }
    if (req.method !== "POST") {
      res.status(405).json({ error: "Method not allowed — POST { action, args }." });
      return;
    }
    const body = await readBody(req);
    const name = typeof body.action === "string" ? body.action : "";
    const def = (Actions as Record<string, (typeof Actions)[keyof typeof Actions]>)[name];
    if (!def) {
      res.status(404).json({ error: `Unknown action "${name}".` });
      return;
    }
    const argsRaw = (body.args && typeof body.args === "object" ? body.args : {}) as Record<string, unknown>;
    const parsed = def.request.safeParse(argsRaw);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      res.status(400).json({
        error: issue
          ? `Invalid request: ${issue.path.join(".") || "args"} — ${issue.message}`
          : "Invalid request.",
      });
      return;
    }
    const args = parsed.data as Record<string, unknown>;

    await ensureSchema();
    const ctx = createCtx();

    if (process.env.OWLGET_REQUIRE_AUTH === "1" && !PUBLIC_ACTIONS.has(name)) {
      // Token from the RAW body: schemas without a sessionToken field
      // strip it during safeParse, which previously 401'd even
      // signed-in users on those actions.
      const token = typeof args.sessionToken === "string" ? args.sessionToken
        : typeof argsRaw.sessionToken === "string" ? argsRaw.sessionToken : undefined;
      const info = (await Actions.getAccessInfo.handler(ctx, { sessionToken: token })) as {
        signedIn?: boolean;
      };
      if (!info.signedIn) {
        res.status(401).json({ error: "Please sign in to use Owlget on this deployment." });
        return;
      }
    }

    const result = await def.handler(ctx, args as never);
    res.status(200).json(result ?? {});
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unexpected server error — please try again.";
    res.status(500).json({ error: message });
  }
}

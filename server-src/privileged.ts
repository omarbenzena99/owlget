// Privileged host functions for Owlget.
//
// Action code runs in a sandbox that must not read the host `process`
// global, so server environment variables (the Vercel deployment's
// GEMINI_API_KEY, TAVILY_API_KEY, DATABASE_URL, AUTH_SECRET, OAuth
// client IDs, …) are read here, on the host, and handed to the action
// that declared this contract. Values are used server-side only; the
// client only ever sees masked last-4 forms or booleans.

import {
  definePrivilegedContracts,
  definePrivilegedHandlers,
  z,
} from "@hatch/space-sdk";

export const privileged = definePrivilegedContracts({
  readEnv: {
    request: z.object({ names: z.array(z.string().min(1).max(80)).max(40) }),
    response: z.object({
      values: z.record(z.string(), z.string().nullable()),
    }),
    timeoutMs: 5000,
  },
});

export const privilegedHandlers = definePrivilegedHandlers(privileged, {
  readEnv(args) {
    const values: Record<string, string | null> = {};
    for (const name of args.names) {
      // Only well-formed env var names are ever read.
      if (!/^[A-Z][A-Z0-9_]*$/.test(name)) {
        values[name] = null;
        continue;
      }
      const v = process.env[name];
      values[name] = typeof v === "string" && v.trim().length > 0 ? v.trim() : null;
    }
    return { values };
  },
});

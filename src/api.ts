// Owlget API client — standalone Vercel build.
//
// The Muse version of this file used `@hatch/space-sdk`'s typed action
// client, which only exists inside Muse. This build is FRONTEND-ONLY:
// calls are dispatched to the local stub in `./lib/backend-stub.ts`, which
// implements the personal-data actions on localStorage and answers the
// AI/live-search actions with an honest "not connected" result.
//
// To connect a real backend later (Vercel Functions + Postgres, ported
// from `server/src/`): replace `callAction` below with a fetch POST of
// `{ action, args }` to your `/api/actions` endpoint — the call sites in
// App.tsx do not change.

import { callAction } from "./lib/backend-stub";

type AnyAction = (args: Record<string, unknown>) => Promise<any>;

const client = new Proxy(
  {},
  {
    get(_target, prop) {
      if (typeof prop !== "string") return undefined;
      return (args: Record<string, unknown> = {}) => {
        // Mirror the Muse client: attach the local session token when one
        // exists; the stub ignores it (single local profile).
        let finalArgs = args;
        try {
          const token = window.localStorage.getItem("modo-session");
          if (token && !("sessionToken" in args) && !("token" in args)) {
            finalArgs = { ...args, sessionToken: token };
          }
        } catch {
          // Private mode / no storage: call without a token.
        }
        return callAction(prop, finalArgs);
      };
    },
  },
);

export const api = client as Record<string, AnyAction>;

// Type helpers kept source-compatible with the Muse client: in this
// frontend-only build the responses are intentionally untyped (`any` via
// `never`-returning actions is avoided — call sites treat results as the
// stub's runtime shapes, which mirror the real actions).
export type ApiRequest<_TClient = unknown, _TName extends string = string> = Record<string, unknown>;
export type ApiResponse<_TClient = unknown, _TName extends string = string> = any;

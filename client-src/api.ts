// Typed RPC client. Types come straight from `server/src/actions.ts` — no
// codegen. `createActionClient` returns a proxy that POSTs `{action, args}`
// to `./actions` and returns the typed response.
//
// `import type { Actions }` is type-only by design: the client bundle never
// pulls in any server runtime (bun:sqlite, file APIs, etc.). With
// `verbatimModuleSyntax: true`, dropping `type` is a compile error.

import type { Actions } from "../../server/src/actions";
import { createActionClient } from "@hatch/space-sdk/client";

const rawApi = createActionClient<typeof Actions>();

// Per-user isolation: when the user is signed in, every action call
// automatically carries their session token as `sessionToken`, so the
// server can scope rows to their account (and owner-gate key/export/
// roadmap actions). Actions that don't declare the field ignore it
// (Zod strips unknown keys). Calls that already pass an explicit
// `token` (the auth actions) are left untouched.
export const api = new Proxy(rawApi, {
  get(target, prop, receiver) {
    const orig = Reflect.get(target, prop, receiver) as unknown;
    if (typeof orig !== "function") return orig;
    return (args: unknown) => {
      let finalArgs = args;
      try {
        const token = window.localStorage.getItem("modo-session");
        if (
          token &&
          args &&
          typeof args === "object" &&
          !Array.isArray(args) &&
          !("sessionToken" in args) &&
          !("token" in args)
        ) {
          finalArgs = { ...(args as Record<string, unknown>), sessionToken: token };
        }
      } catch {
        // Private mode / no storage: call without a session token.
      }
      return (orig as (a: unknown) => unknown).call(target, finalArgs);
    };
  },
}) as typeof rawApi;

// Re-exported for convenience so client code can do
//
//     import { api, type ApiResponse } from "./api";
//     type Article = ApiResponse<typeof api, "listArticles">["articles"][number];
//
// They are also available directly from "@hatch/space-sdk/client".
export type { ApiRequest, ApiResponse } from "@hatch/space-sdk/client";

// Owlget API client — standalone Vercel build.
//
// Every call POSTs `{ action, args }` to the real backend in
// `api/actions.ts` (Vercel Functions + Postgres), which runs the same
// 112 typed actions as the Muse app — live deal search, chat, voice,
// receipt scanning, accounts with per-user isolation. There is no
// local stub anymore: if the backend or its env keys are missing, the
// server answers with a plain-language error and the UI shows it.
//
// `VITE_OWLGET_API_URL` can point the client at a different endpoint;
// by default it uses the same-origin `/api/actions`.

const API_URL: string =
  (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.VITE_OWLGET_API_URL ??
  "/api/actions";

import type { z } from "zod";
import type { Actions } from "../server/src/actions-types";

type AnyAction = (args: Record<string, unknown>) => Promise<any>;

async function callAction(name: string, args: Record<string, unknown>): Promise<unknown> {
  let res: Response;
  try {
    res = await fetch(API_URL, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: name, args }),
    });
  } catch {
    throw new Error("Could not reach the Owlget server — check your connection and try again.");
  }
  const data = (await res.json().catch(() => null)) as Record<string, unknown> | null;
  if (!res.ok) {
    const message =
      data && typeof data.error === "string" && data.error.length > 0
        ? data.error
        : `The Owlget server answered with an error (${res.status}) — please try again.`;
    throw new Error(message);
  }
  return data ?? {};
}

const client = new Proxy(
  {},
  {
    get(_target, prop) {
      if (typeof prop !== "string") return undefined;
      return (args: Record<string, unknown> = {}) => {
        // Mirror the Muse client: attach the local session token when
        // one exists, so the server can scope rows to the signed-in
        // account. Calls that pass an explicit `token` (the auth
        // actions) are left untouched.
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

export const api = client as unknown as {
  [K in keyof typeof Actions]: (
    args: z.input<(typeof Actions)[K]["request"]>,
  ) => Promise<z.infer<(typeof Actions)[K]["response"]>>;
};

// Type helpers kept source-compatible with the Muse client: the
// request/response shapes are inferred from the real ported action
// definitions, so `ApiResponse<typeof api, "listWishlist">` is the
// actual response type the server returns.
export type ApiRequest<TClient, TName extends keyof TClient> =
  TClient[TName] extends (args: infer A) => unknown ? A : never;
export type ApiResponse<TClient, TName extends keyof TClient> =
  TClient[TName] extends (args: never) => Promise<infer R> ? R : never;

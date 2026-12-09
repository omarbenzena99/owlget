// Stand-in for `@space/privileged` (the Muse host-capability module).
//
// The Muse app declares one privileged contract, `readEnv`, so sandboxed
// action code can read the deployment's environment variables (API keys,
// DATABASE_URL, AUTH_SECRET, OAuth client IDs) without touching the host
// `process` global. On Vercel there is no sandbox boundary — the function
// IS the host — so the descriptor is a plain token and
// `ctx.executePrivileged` (see ./runtime.ts) reads `process.env`
// directly, applying the same name validation the Muse host handler did.
// Values are used server-side only; clients only ever see masked last-4
// forms or booleans.

export const privileged = {
  readEnv: { contract: "readEnv" },
};

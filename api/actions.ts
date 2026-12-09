// Placeholder API route for the future Owlget backend.
//
// This package is currently FRONTEND-ONLY: the client never calls this
// endpoint (it dispatches to the local stub in `src/lib/backend-stub.ts`).
// The route exists so the Vercel project shape is already correct for
// the backend port: implement the 112 actions from `server/src/actions.ts`
// here (or as one file per action under `api/`), backed by Postgres via
// `DATABASE_URL` (schema: `server/src/schema.ts`, migrations: `drizzle/`),
// then switch `src/api.ts` to POST `{ action, args }` to `/api/actions`.
//
// Until then it answers honestly instead of pretending to be a backend.

export default function handler(_req: unknown, res: any) {
  res.status(501).json({
    ok: false,
    error: "backend_not_ported",
    message:
      "The Owlget backend is not ported to Vercel yet. This deployment is frontend-only: personal data is stored in the browser, and live search/AI actions are stubbed. See README.md → 'Going fully live'.",
  });
}

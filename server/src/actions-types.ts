// The real Owlget action definitions for the standalone build.
//
// In the Muse artifact, App.tsx imports `type { Actions }` from the
// server actions module. Here the same export name resolves to the
// ported Vercel backend (`api/_lib/actions.ts` — the Muse actions with
// only their import lines changed), so the client's `actionFields`
// typing and `ApiResponse<typeof api, …>` row types are the REAL
// request/response shapes, checked by `npm run typecheck`.
//
// This module is only ever imported via `import type`, so the server
// code is type-checked alongside the client but never bundled into it.

import { Actions as PortedActions } from "../../api/_lib/actions.js";

export const Actions = PortedActions;
export type Actions = typeof PortedActions;

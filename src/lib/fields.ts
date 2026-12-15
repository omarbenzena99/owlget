// Replacement for the `@hatch/space-sdk/fields` build-time macro.
//
// In Muse, `actionFields<typeof Actions>()` reads each action's Zod
// request schema at build time and spreads matching HTML constraints
// (maxLength, min/max, required…) onto the inputs. Outside Muse there
// is no macro, so this returns an empty attribute set for every
// action/field pair: inputs keep the app's own client-side validation
// and inline error messages. The limits themselves are NOT lost — the
// real backend (api/actions.ts) validates every request against the
// same Zod schemas server-side, which is the enforcement that matters.

type FieldAttrs = Record<string, never>;

export function actionFields<TActions>(): { [K in keyof TActions]: Record<string, FieldAttrs> } {
  const fieldCache: Record<string, FieldAttrs> = {};
  return new Proxy(
    {},
    {
      get(_target, action) {
        if (typeof action !== "string") return undefined;
        return new Proxy(fieldCache, {
          get(cache, field) {
            if (typeof field !== "string") return undefined;
            return (cache[field] ??= {});
          },
        });
      },
    },
  ) as { [K in keyof TActions]: Record<string, FieldAttrs> };
}

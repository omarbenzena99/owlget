// Replacement for the `@hatch/space-sdk/fields` build-time macro.
//
// In Muse, `actionFields<typeof Actions>()` reads each action's Zod
// request schema at build time and spreads matching HTML constraints
// (maxLength, min/max, required…) onto the inputs. Outside Muse there is
// no schema to read at build time, so this returns an empty attribute set
// for every action/field pair: inputs keep the app's own client-side
// validation and inline error messages, and the standalone stub applies
// no length limits. When the real backend is ported, restore server-side
// validation in the Vercel Functions — never rely on these attributes.

type FieldAttrs = Record<string, never>;

export function actionFields<_TActions>(): Record<string, Record<string, FieldAttrs>> {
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
  ) as Record<string, Record<string, FieldAttrs>>;
}

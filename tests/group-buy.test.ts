// Group-buy multi-user regression: a second account joining by code
// must actually see the group afterwards, the creator must see both
// members, and the gathering -> negotiating transition must persist
// (not just be claimed in the join response).
import { describe, test, expect, beforeAll } from "bun:test";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import * as schema from "../api/_lib/schema.js";
import { __setDbForTests, ensureSchema } from "../api/_lib/db.js";
import { createCtx } from "../api/_lib/runtime.js";
import { Actions } from "../api/_lib/actions.js";

type Handler = (ctx: ReturnType<typeof createCtx>, args: never) => Promise<Record<string, unknown>>;
const call = (name: string, args: Record<string, unknown> = {}): Promise<Record<string, unknown>> => {
  const def = (Actions as Record<string, { handler: Handler }>)[name];
  if (!def) throw new Error(`missing action ${name}`);
  return def.handler(createCtx(), args as never);
};

type Group = { id: number; code: string; status: string; memberCount: number; members: string[] };
let tokenA = "";
let tokenB = "";
let tokenC = "";
let group: Group;

beforeAll(async () => {
  const client = new PGlite();
  __setDbForTests(drizzle(client, { schema }) as never);
  await ensureSchema();
  tokenA = (await call("registerWithEmail", { name: "Creator", email: "creator@example.com", password: "password-a-123" })).token as string;
  tokenB = (await call("registerWithEmail", { name: "Joiner", email: "joiner@example.com", password: "password-b-123" })).token as string;
  tokenC = (await call("registerWithEmail", { name: "Outsider", email: "outsider@example.com", password: "password-c-123" })).token as string;
});

describe("group buy across accounts", () => {
  test("creator creates, second account joins by code", async () => {
    const created = await call("createGroupBuy", { sessionToken: tokenA, productName: "Sony WH-1000XM5 headphones", creatorName: "Creator" });
    group = created.group as Group;
    expect(group.memberCount).toBe(1);
    expect(group.status).toBe("gathering");
    const joined = await call("joinGroupBuy", { sessionToken: tokenB, code: group.code.toLowerCase(), name: "Joiner" });
    const jg = joined.group as Group;
    expect(jg.memberCount).toBe(2);
    expect(jg.status).toBe("negotiating");
  });

  test("joiner can list the joined group with both members", async () => {
    const { groups } = await call("listGroupBuys", { sessionToken: tokenB }) as { groups: Group[] };
    const mine = groups.find((g) => g.id === group.id);
    expect(mine).toBeTruthy();
    expect(mine!.memberCount).toBe(2);
    expect(mine!.members).toContain("Creator");
    expect(mine!.members).toContain("Joiner");
    expect(mine!.status).toBe("negotiating");
  });

  test("creator sees both members and persisted negotiating status", async () => {
    const { groups } = await call("listGroupBuys", { sessionToken: tokenA }) as { groups: Group[] };
    const mine = groups.find((g) => g.id === group.id);
    expect(mine).toBeTruthy();
    expect(mine!.memberCount).toBe(2);
    expect(mine!.members).toContain("Joiner");
    expect(mine!.status).toBe("negotiating");
  });

  test("re-joining does not duplicate the member", async () => {
    const again = await call("joinGroupBuy", { sessionToken: tokenB, code: group.code, name: "Joiner Again" });
    expect((again.group as Group).memberCount).toBe(2);
  });

  test("outsider who never joined cannot list the group", async () => {
    const { groups } = await call("listGroupBuys", { sessionToken: tokenC }) as { groups: Group[] };
    expect(groups.find((g) => g.id === group.id)).toBe(undefined);
  });

  test("closed group rejects new joins", async () => {
    await call("setGroupBuyStatus", { sessionToken: tokenA, id: group.id, status: "closed" });
    const late = await call("joinGroupBuy", { sessionToken: tokenC, code: group.code, name: "Outsider" });
    expect(late.group).toBeNull();
  });
});

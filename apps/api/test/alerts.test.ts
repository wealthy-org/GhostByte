import { createHmac } from "node:crypto";
import { PGlite } from "@electric-sql/pglite";
import { privateKeyToAccount } from "viem/accounts";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { createStore, type Store } from "@ghostbyte/db";

const state = vi.hoisted(() => ({ store: null as unknown, supply: "100", broken: false, moved: false, inbox: [] as { text: string; date: number }[], sent: [] as string[] }));
vi.mock("@ghostbyte/db", async (original) => ({ ...(await original<object>()), getStore: () => state.store }));
vi.mock("@ghostbyte/scanner/scan", () => ({
  ScanError: class extends Error {},
  scanToken: async () => ({ owner: null, paused: null, score: 0, codeHash: "0x1", blockNumber: "1", token: { symbol: "OWL.com\n", totalSupply: state.supply } }),
}));

vi.mock("@ghostbyte/alerts/transfers", () => ({ largeTransfers: async () => (state.moved ? [{ from: `0x${"1".repeat(40)}`, to: `0x${"2".repeat(40)}`, value: 50n, block: 2n }] : []) }));

const account = privateKeyToAccount(`0x${"1".repeat(64)}`);
const token = `0x${"a".repeat(40)}`;
let app: (typeof import("../src/app"))["app"];
let request: (path: string, body?: object, bearer?: string) => Promise<{ status: number; data: any }>;

beforeAll(async () => {
  Object.assign(process.env, { DATABASE_URL: "x", TELEGRAM_BOT_TOKEN: "secret-token", SESSION_SECRET: "s", CRON_SECRET: "cron" });
  const pg = new PGlite();
  state.store = createStore({
    query: async <T>(text: string, params: unknown[] = []) => (await pg.query<T>(text, params)).rows,
    transaction: async (statements) => {
      await pg.transaction(async (tx) => { for (const [text, params = []] of statements) await tx.query(text, params); });
    },
  }) satisfies Store;
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    const body = JSON.parse(String(init.body));
    const reply = (result: unknown) => new Response(JSON.stringify({ ok: true, result }));
    if (url.endsWith("/getMe")) return reply({ username: "test_bot" });
    if (url.endsWith("/getUpdates") && state.broken) return new Response("{}", { status: 409 });
    if (url.endsWith("/getUpdates")) return reply(state.inbox.map((m, i) => ({ update_id: i + 1, message: { ...m, chat: { id: 7, type: "private" } } })).filter((u) => u.update_id >= body.offset).slice(0, 100));
    state.sent.push(body.text);
    return reply({});
  });
  ({ app } = await import("../src/app"));
  request = async (path, body, bearer) => {
    const res = await app.request(`/api${path}`, {
      method: body ? "POST" : "GET",
      headers: { ...(body ? { "content-type": "application/json" } : {}), ...(bearer ? { authorization: `Bearer ${bearer}` } : {}) },
      body: body && JSON.stringify(body),
    });
    return { status: res.status, data: await res.json() };
  };
});

describe("Telegram alerts", () => {
  it("answers webhook messages only with the right secret", async () => {
    const send = (secret: string, text: string) => app.request("/api/alerts/webhook", { method: "POST", headers: { "content-type": "application/json", "x-telegram-bot-api-secret-token": secret }, body: JSON.stringify({ message: { text, date: 1, chat: { id: 9, type: "private" } } }) });
    expect((await send("wrong", "/help")).status).toBe(401);
    state.sent.length = 0;
    const secret = createHmac("sha256", "secret-token").update("webhook").digest("hex");
    expect((await send(secret, "/status")).status).toBe(200);
    expect((await send(secret, "/help")).status).toBe(200);
    expect(state.sent[0]).toContain("Nothing is being watched");
    expect(state.sent[1]).toContain("/stop");
  });

  it("signs in, links a chat, sends one alert per change and honours /stop", async () => {
    expect((await request("/alerts/me")).status).toBe(401);
    const { data: challenge } = await request("/auth/challenge", { address: account.address });
    const signed = { address: account.address, signature: await account.signMessage({ message: challenge.message }) };
    const session = (await request("/auth/verify", signed)).data.token as string;
    expect((await request("/auth/verify", signed)).status).toBe(401);

    expect((await request("/alerts/watches", { address: token }, session)).data.watches[0].name).toBe("OWLcom");
    const link = (await request("/alerts/link", {}, session)).data;
    expect(link.url).toBe(`https://t.me/test_bot?start=${link.code}`);
    expect((await request("/alerts/link/confirm", { code: link.code }, session)).status).toBe(409);
    state.inbox.push({ text: `/start ${link.code}`, date: Math.floor(Date.now() / 1000) });
    expect((await request("/alerts/link/confirm", { code: link.code }, session)).data.linked).toBe(true);

    expect((await request("/alerts/run", {}, "wrong")).status).toBe(401);
    state.sent.length = 0;
    expect((await request("/alerts/run", {}, "cron")).data).toEqual({ checked: 1, sent: 0, failed: 0 });
    state.supply = "200";
    expect((await request("/alerts/run", {}, "cron")).data.sent).toBe(1);
    expect((await request("/alerts/run", {}, "cron")).data.sent).toBe(0);
    expect(state.sent[0]).toContain("Total supply changed");

    state.moved = true;
    expect((await request("/alerts/run", {}, "cron")).data.sent).toBe(1);
    expect(state.sent.at(-1)).toContain("Large transfer of 25% of supply");
    state.moved = false;

    state.broken = true;
    state.supply = "300";
    expect((await request("/alerts/run", {}, "cron")).data).toEqual({ checked: 1, sent: 1, failed: 0, warning: "Telegram getUpdates failed (409)." });
    state.broken = false;

    state.inbox.push({ text: "/stop", date: Math.floor(Date.now() / 1000) + 5 });
    await request("/alerts/run", {}, "cron");
    expect((await request("/alerts/me", undefined, session)).data.linked).toBe(false);

    expect((await request("/alerts/delete", {})).status).toBe(401);
    expect((await request("/alerts/delete", {}, session)).data).toMatchObject({ linked: false, watches: [] });
  });
});

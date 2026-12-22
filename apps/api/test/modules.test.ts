import { PGlite } from "@electric-sql/pglite";
import type { PublicClient } from "viem";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { privateKeyToAccount } from "viem/accounts";
import { createStore, type Store } from "@ghostbyte/db";
import { fixedSupplyToken, tokenFactory } from "@ghostbyte/shared/artifacts";
import { matchContract, verifyContract } from "../src/verify";

const state = vi.hoisted(() => ({ store: null as unknown }));
vi.mock("@ghostbyte/db", async (original) => ({ ...(await original<typeof import("@ghostbyte/db")>()), getStore: () => state.store }));

const account = privateKeyToAccount(`0x${"7".repeat(64)}`);
let app: typeof import("../src/app").app;
let session = "";
beforeAll(async () => {
  const pg = new PGlite();
  state.store = createStore({
    query: async <T>(text: string, params: unknown[] = []) => (await pg.query<T>(text, params)).rows,
    transaction: async (statements) => { await pg.transaction(async (tx) => { for (const [text, params = []] of statements) await tx.query(text, params); }); },
  });
  app = (await import("../src/app")).app;
  const challenge = await call("/auth/challenge", { address: account.address });
  const signature = await account.signMessage({ message: challenge.data.message });
  session = (await call("/auth/verify", { address: account.address, signature })).data.token;
}, 30_000);

async function call(path: string, body?: object, token = "") {
  const res = await app.request(`/api${path}`, {
    method: body ? "POST" : "GET",
    headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, data: (await res.json()) as Record<string, never> };
}

describe("server accounts", () => {
  it("counts only answers the server checked, once each", async () => {
    expect((await call("/progress")).status).toBe(401);
    expect((await call("/academy/check", { id: "wallet", answer: 2 }, session)).data).toEqual({ correct: false });
    await call("/academy/check", { id: "wallet", answer: 0 }, session);
    await call("/academy/check", { id: "wallet", answer: 0 }, session);
    expect((await call("/progress", undefined, session)).data).toMatchObject({ wallet: 1, lessons: ["wallet"], scan: 0 });
    await call("/progress/delete", {}, session);
    expect((await call("/progress", undefined, session)).data).toMatchObject({ lessons: [] });
  });
  it("keeps the rate limit in the database", async () => {
    const store = state.store as Store;
    expect(await store.hit("k", 60_000)).toBe(1);
    expect(await store.hit("k", 60_000)).toBe(2);
    let last = 0;
    for (let i = 0; i < 13; i++) last = (await call("/academy/check", { id: "risk", answer: 0 })).status;
    expect(last).toBe(429);
  });
});

describe("source verification", () => {
  it("accepts only GHOSTBYTE bytecode and submits its source", async () => {
    expect(matchContract(fixedSupplyToken.deployedBytecode)).toBe("FixedSupplyToken");
    expect(matchContract(tokenFactory.deployedBytecode)).toBe("TokenFactory");
    const sent: string[] = [];
    const request = (async (url: string, init?: RequestInit) => { sent.push(`${init?.method ?? "GET"} ${url}`); return new Response("{}"); }) as typeof fetch;
    const client = (code: string) => ({ getCode: async () => code }) as unknown as PublicClient;
    expect(await verifyContract(client("0x6000"), account.address, request)).toEqual({ status: "unknown" });
    expect(sent).toHaveLength(0);
    expect(await verifyContract(client(fixedSupplyToken.deployedBytecode), account.address, request)).toEqual({ status: "submitted", name: "FixedSupplyToken" });
    expect(sent[1]).toContain("POST");
  });
});

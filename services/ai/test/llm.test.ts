import { describe, expect, it } from "vitest";
import { aiHealth, llmProvider, modelProviders } from "../src/llm";

const reply = (content: string, status = 200) =>
  llmProvider({ id: "test", url: "https://model.invalid", key: "k", model: "m", request: (async () => new Response(JSON.stringify({ choices: [{ message: { content } }] }), { status })) as typeof fetch });

describe("model provider", () => {
  it("sanitises drafts from the model", async () => {
    const { draft } = await reply('```json\n{"name":"Night Owl","symbol":"$owl!","supply":"5,000,000","metadataURI":"http://evil","notes":["ok",7]}\n```').draft("x");
    expect(draft).toEqual({ name: "Night Owl", symbol: "OWL", supply: "5000000", metadataURI: "" });
  });
  it("keeps the score line and warning from the rules", async () => {
    const out = await reply("First point.\n\nSecond point.").explain(0, []);
    expect(out).toHaveLength(4);
    expect(out[0]).toContain("Risk score: 0 out of 100");
    expect(out.at(-1)).toContain("not a professional audit");
  });
  it("rejects safety claims and failed requests", async () => {
    await expect(reply("This token is completely safe.").explain(0, [])).rejects.toThrow("safety claim");
    await expect(reply("x", 429).explain(0, [])).rejects.toThrow("429");
  });
  it("uses only providers that have a key, Gemini first", () => {
    expect(modelProviders({})).toEqual([]);
    expect(modelProviders({ GROQ_API_KEY: "b", GEMINI_API_KEY: "a" }).map((p) => p.id)).toEqual(["Google Gemini", "Groq"]);
  });
});

describe("model fallback", () => {
  it("tries the next variant on a rejected model and records why it failed", async () => {
    const asked: string[] = [];
    const provider = llmProvider({
      id: "fallback", url: "https://model.invalid", key: "k", model: "old", fallbacks: [{ model: "new" }],
      request: (async (_: string, init: RequestInit) => {
        const { model } = JSON.parse(String(init.body));
        asked.push(model);
        return model === "new" ? new Response(JSON.stringify({ choices: [{ message: { content: "ready" } }] })) : new Response("{}", { status: 404 });
      }) as unknown as typeof fetch,
    });
    await provider.ping!();
    expect(asked).toEqual(["old", "new"]);
    expect(aiHealth().fallback).toMatchObject({ ok: true, model: "new" });
    const broken = llmProvider({ id: "broken", url: "u", key: "k", model: "m", request: (async () => new Response(JSON.stringify({ error: { message: "bad key=AIzaSECRET" } }), { status: 401 })) as typeof fetch });
    await expect(broken.ping!()).rejects.toThrow("401");
    expect(aiHealth().broken!.error).not.toContain("SECRET");
  });

  it("moves to the next variant when a model times out", async () => {
    let calls = 0;
    const provider = llmProvider({
      id: "slow", url: "https://model.invalid", key: "k", model: "slow", fallbacks: [{ model: "quick" }],
      request: (async () => {
        if (++calls === 1) throw new DOMException("The operation was aborted due to timeout", "TimeoutError");
        return new Response(JSON.stringify({ choices: [{ message: { content: "ready" } }] }));
      }) as typeof fetch,
    });
    await provider.ping!();
    expect(aiHealth().slow).toMatchObject({ ok: true, model: "quick" });
  });
});

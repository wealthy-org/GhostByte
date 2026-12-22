import { describe, expect, it } from "vitest";
import { llmProvider, modelProviders } from "../src/llm";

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
    expect(out[0]).toContain("score of 0");
    expect(out.at(-1)).toContain("not an audit");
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

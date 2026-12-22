import { explain as ruleExplain, type Finding } from "@ghostbyte/scanner/rules";
import { emptyDraft } from "@ghostbyte/shared/schema";
import { DRAFT_PROMPT, EXPLAIN_PROMPT } from "./prompts";
import type { AiProvider } from "./provider";

type Config = { id: string; url: string; key: string; model: string; extra?: object; request?: typeof fetch };

const UNSAFE = /\b(is|are|looks|seems|appears)\s+(completely\s+|totally\s+|very\s+|perfectly\s+)?safe\b|risk[- ]free|(?<!not |cannot be )\bguaranteed\b/i;
const text = (value: unknown, max: number) => (typeof value === "string" ? value.trim().slice(0, max) : "");

/** A provider for any OpenAI-compatible chat endpoint. It only reads and writes text. */
export function llmProvider({ id, url, key, model, extra, request = fetch }: Config): AiProvider {
  async function chat(system: string, user: string) {
    const res = await request(url, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
      body: JSON.stringify({ model, max_tokens: 1500, ...extra, messages: [{ role: "system", content: system }, { role: "user", content: user }] }),
      signal: AbortSignal.timeout(12_000),
    });
    if (!res.ok) throw new Error(`${id} answered ${res.status}`);
    const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    const content = data.choices?.[0]?.message?.content?.trim();
    if (!content) throw new Error(`${id} returned no text`);
    return content;
  }

  return {
    id,
    async draft(description) {
      const reply = await chat(DRAFT_PROMPT, description.slice(0, 600));
      const data = JSON.parse(reply.slice(reply.indexOf("{"), reply.lastIndexOf("}") + 1)) as Record<string, unknown>;
      const supply = String(data.supply ?? "").replace(/[,_\s]/g, "");
      return {
        draft: {
          name: text(data.name, 50),
          symbol: text(data.symbol, 30).replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, 11),
          supply: /^\d{1,16}$/.test(supply) ? supply : emptyDraft.supply,
          metadataURI: "",
        },
        notes: Array.isArray(data.notes) ? data.notes.map((n) => text(n, 200)).filter(Boolean).slice(0, 4) : [],
      };
    },
    async explain(score: number, findings: Finding[]) {
      const relevant = findings.filter((f) => f.status !== "pass").map(({ title, severity, status, explanation, evidence, limitation }) => ({ title, severity, status, explanation, evidence: evidence.slice(0, 200), limitation }));
      const reply = await chat(EXPLAIN_PROMPT, JSON.stringify({ score, findings: relevant, passedChecks: findings.length - relevant.length }));
      const paragraphs = reply.replace(/[*#`]/g, "").split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean).slice(0, 4);
      if (UNSAFE.test(paragraphs.join(" "))) throw new Error(`${id} made a safety claim`);
      // The score line and the closing warning always come from the rules, never from the model.
      const fixed = ruleExplain(score, findings);
      return [fixed[0]!, ...paragraphs, fixed.at(-1)!];
    },
  };
}

/** Configured models, best first. Empty when no key is set. */
export function modelProviders(env: Record<string, string | undefined> = process.env): AiProvider[] {
  const gemini = env.GEMINI_MODEL || "gemini-helium";
  return [
    ...(env.GEMINI_API_KEY ? [llmProvider({
      id: "Google Gemini", key: env.GEMINI_API_KEY, model: gemini,
      url: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
      extra: gemini === "gemini-helium" ? { reasoning_effort: "minimal" } : {},
    })] : []),
    ...(env.GROQ_API_KEY ? [llmProvider({
      id: "Groq", key: env.GROQ_API_KEY, model: env.GROQ_MODEL || "openai/gpt-oss-120b",
      url: "https://api.groq.com/openai/v1/chat/completions", extra: { reasoning_effort: "low" },
    })] : []),
  ];
}

import { explain as ruleExplain, type Finding } from "@ghostbyte/scanner/rules";
import { emptyDraft } from "@ghostbyte/shared/schema";
import { DRAFT_PROMPT, EXPLAIN_PROMPT } from "./prompts";
import type { AiProvider } from "./provider";

type Variant = { model: string; extra?: object };
type Config = { id: string; url: string; key: string; model: string; extra?: object; fallbacks?: Variant[]; request?: typeof fetch };

export type Health = { ok: boolean; at: string; model?: string; error?: string };
const health = new Map<string, Health>();
/** The last real call to each provider in this server instance. */
export const aiHealth = () => Object.fromEntries(health);

/** Keeps the reason readable without ever echoing a key. */
const redact = (message: string) => message.replace(/AIza[\w-]+|gsk_\w+|(key|token)=\S+/gi, "[hidden]").slice(0, 160);

const UNSAFE = /\b(is|are|looks|seems|appears)\s+(completely\s+|totally\s+|very\s+|perfectly\s+)?safe\b|risk[- ]free|(?<!not |cannot be )\bguaranteed\b/i;
const text = (value: unknown, max: number) => (typeof value === "string" ? value.trim().slice(0, max) : "");

/** A provider for any OpenAI-compatible chat endpoint. It only reads and writes text. */
export function llmProvider({ id, url, key, model, extra, fallbacks = [], request = fetch }: Config): AiProvider {
  async function attempt(variant: Variant, system: string, user: string, deadline: number) {
    const res = await request(url, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
      // Reasoning tokens count against this limit, so it is well above the length of the answer.
      body: JSON.stringify({ model: variant.model, max_tokens: 4000, ...variant.extra, messages: [{ role: "system", content: system }, { role: "user", content: user }] }),
      signal: AbortSignal.timeout(Math.max(1000, Math.min(14_000, deadline - Date.now()))),
    });
    if (!res.ok) {
      const body = (await res.json().catch(() => null)) as unknown;
      const detail = (Array.isArray(body) ? body[0] : body) as { error?: { message?: string } } | null;
      throw Object.assign(new Error(redact(`${id} answered ${res.status} for ${variant.model}. ${detail?.error?.message ?? ""}`.trim())), { status: res.status });
    }
    const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    const content = data.choices?.[0]?.message?.content?.trim();
    if (!content) throw Object.assign(new Error(`${id} returned no text for ${variant.model}`), { status: 0 });
    return content;
  }

  async function chat(system: string, user: string) {
    const deadline = Date.now() + 22_000;
    // A rejected option, a retired model or a used-up quota may work with the next variant.
    const variants: Variant[] = [{ model, extra }, ...(extra ? [{ model }] : []), ...fallbacks];
    for (let i = 0; ; i++) {
      try {
        const content = await attempt(variants[i]!, system, user, deadline);
        health.set(id, { ok: true, at: new Date().toISOString(), model: variants[i]!.model });
        return content;
      } catch (error) {
        const status = (error as { status?: number }).status;
        // A model that is too slow is as unusable as one that is down.
        const retryable = (error as Error).name === "TimeoutError" || [0, 400, 404, 429, 500, 503].includes(status ?? -1);
        if (i + 1 < variants.length && retryable && Date.now() < deadline) continue;
        health.set(id, { ok: false, at: new Date().toISOString(), error: redact((error as Error).message) });
        throw error;
      }
    }
  }

  return {
    id,
    async ping() {
      await chat("Answer with the single word: ready.", "ping");
    },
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
      extra: gemini === "gemini-helium" ? { reasoning_effort: "minimal" } : undefined,
      fallbacks: [{ model: "gemini-3.5-flash-lite" }, { model: "gemini-3.1-flash-lite" }],
    })] : []),
    ...(env.GROQ_API_KEY ? [llmProvider({
      id: "Groq", key: env.GROQ_API_KEY, model: env.GROQ_MODEL || "openai/gpt-oss-120b",
      url: "https://api.groq.com/openai/v1/chat/completions", extra: { reasoning_effort: "low" },
    })] : []),
  ];
}

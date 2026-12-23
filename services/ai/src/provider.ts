import { explain, type Finding } from "@ghostbyte/scanner/rules";
import { validateDraft } from "@ghostbyte/shared/schema";
import { draftFromDescription } from "./draft";
import type { DraftResult } from "./schema";

/** Read-only adapter. A model provider must implement this and can never sign or send transactions. */
export interface AiProvider {
  id: string;
  draft(description: string): Promise<DraftResult>;
  /** A small real request, used to check that the model answers. */
  ping?(): Promise<void>;
  explain(score: number, findings: Finding[]): Promise<string[]>;
}

export const rulesProvider: AiProvider = {
  id: "rules",
  draft: async (description) => draftFromDescription(description),
  explain: async (score, findings) => explain(score, findings),
};

/** Output from any provider passes the same deterministic validation. */
export async function safeDraft(provider: AiProvider, description: string) {
  const result = await provider.draft(description);
  return { ...result, errors: validateDraft(result.draft), provider: provider.id };
}

import { describe, expect, it } from "vitest";
import { defaultAllocations, unlockedAt } from "@/lib/simulate";
import { draftFromDescription, validateDraft } from "@/lib/token";

describe("assistant and validation", () => {
  it("drafts from a sentence", () => expect(draftFromDescription("A token called Night Owl, symbol OWL, with 5 million supply").draft).toMatchObject({ name: "Night Owl", symbol: "OWL", supply: "5000000" }));
  it("handles decimals and derived symbols", () => expect(draftFromDescription("named Blue Fox with 2.5 billion tokens").draft).toMatchObject({ name: "Blue Fox", symbol: "BF", supply: "2500000000" }));
  it("warns about unsupported features", () => expect(draftFromDescription("named Tax Coin with a 5% tax").notes.join(" ")).toContain("not available"));
  it("rejects bad input", () => expect(Object.keys(validateDraft({ name: "", symbol: "a!", supply: "0", metadataURI: "javascript:x" }))).toHaveLength(4));
  it("applies cliffs and reaches full unlock", () => {
    expect(unlockedAt(defaultAllocations, 0)).toBe(25);
    expect(unlockedAt(defaultAllocations, 48)).toBe(100);
  });
});

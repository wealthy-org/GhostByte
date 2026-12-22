import { validateDraft } from "@ghostbyte/shared/schema";
import { defaultAllocations, unlockedAt } from "@ghostbyte/shared/simulate";
import { describe, expect, it } from "vitest";

describe("schema and simulation", () => {
  it("rejects bad input", () => expect(Object.keys(validateDraft({ name: "", symbol: "a!", supply: "0", metadataURI: "javascript:x" }))).toHaveLength(4));
  it("applies cliffs and reaches full unlock", () => {
    expect(unlockedAt(defaultAllocations, 0)).toBe(25);
    expect(unlockedAt(defaultAllocations, 48)).toBe(100);
  });
});

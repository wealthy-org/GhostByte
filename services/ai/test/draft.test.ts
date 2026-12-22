import { describe, expect, it } from "vitest";
import { draftFromDescription, rulesProvider, safeDraft } from "../src";

describe("assistant", () => {
  it("drafts from a sentence", () => expect(draftFromDescription("A token called Night Owl, symbol OWL, with 5 million supply").draft).toMatchObject({ name: "Night Owl", symbol: "OWL", supply: "5000000" }));
  it("handles decimals and derived symbols", () => expect(draftFromDescription("named Blue Fox with 2.5 billion tokens").draft).toMatchObject({ name: "Blue Fox", symbol: "BF", supply: "2500000000" }));
  it("warns about unsupported features", () => expect(draftFromDescription("named Tax Coin with a 5% tax").notes.join(" ")).toContain("not available"));
  it("validates provider output", async () => expect((await safeDraft(rulesProvider, "hello")).errors).toHaveProperty("name"));
});

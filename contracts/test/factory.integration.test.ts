import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { runRules } from "@ghostbyte/scanner/rules";
import { collectFacts } from "@ghostbyte/scanner/scan";
import { startChain } from "./anvil";

let chain: Awaited<ReturnType<typeof startChain>>;
beforeAll(async () => { chain = await startChain(8592); });
afterAll(() => { chain.stop(); });

describe("TokenFactory", () => {
  it("rejects invalid input", async () => {
    await expect(chain.launch("", "OWL", 1n)).rejects.toThrow();
    await expect(chain.launch("A", "TOOLONGSYMBOL", 1n)).rejects.toThrow();
    await expect(chain.launch("A", "A", 0n)).rejects.toThrow();
  });
  it("produces a token the scanner reads with no flags", async () => {
    const address = await chain.launch("Clean", "CLN", 10n ** 18n);
    const facts = await collectFacts(chain.reader as never, address, await chain.reader.getBlockNumber({ cacheTime: 0 }));
    expect(runRules(facts!).score).toBe(0);
  });
});

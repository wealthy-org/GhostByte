import { describe, expect, it } from "vitest";
import { detectChanges, mergeAlerts } from "../src/detect";

const base = { owner: null, supply: "1", codeHash: "0xa", paused: false, score: 0, block: "1" };

describe("alerts", () => {
  it("reports nothing without changes", () => expect(detectChanges("0x1", "A", base, { ...base, block: "2" })).toHaveLength(0));
  it("reports each changed field once", () => {
    const fresh = detectChanges("0x1", "A", base, { ...base, supply: "2", paused: true });
    expect(fresh).toHaveLength(2);
    expect(mergeAlerts(fresh, fresh)).toHaveLength(2);
  });
});

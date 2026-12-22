import { toFunctionSelector } from "viem";
import { describe, expect, it } from "vitest";
import { SELECTOR_RULES, disassemble, runRules, type Facts } from "../src/rules";

const push4 = (signature: string) => `63${toFunctionSelector(signature).slice(2)}`;
const base: Facts = {
  bytecode: `0x${push4("transfer(address,uint256)")}${push4("approve(address,uint256)")}`,
  implementation: null, proxyKind: null, owner: null, paused: null,
  erc20: { name: "A", symbol: "A", decimals: 18, totalSupply: "1" },
};
const status = (facts: Partial<Facts>, id: string) => runRules({ ...base, ...facts }).findings.find((f) => f.id === id)!.status;

describe("rules", () => {
  it("scores a plain token at zero", () => expect(runRules(base).score).toBe(0));
  it.each(SELECTOR_RULES)("flags $id", (rule) => expect(status({ bytecode: base.bytecode + push4(rule.signatures[0]) }, rule.id)).toBe("flag"));
  it("flags a missing ERC-20 interface", () => expect(status({ bytecode: "0x00" }, "erc20")).toBe("flag"));
  it("flags proxies", () => expect(status({ proxyKind: "EIP-1967" }, "proxy")).toBe("flag"));
  it("marks selector checks unavailable when the implementation is unreadable", () => expect(status({ proxyKind: "EIP-1967" }, "mint")).toBe("unavailable"));
  it("handles owner states", () => {
    expect(status({ owner: `0x${"1".repeat(40)}` }, "owner")).toBe("flag");
    expect(status({ owner: `0x${"0".repeat(40)}` }, "owner")).toBe("pass");
    expect(status({}, "owner")).toBe("unavailable");
  });
  it("flags paused, selfdestruct and delegatecall", () => {
    expect(status({ paused: true }, "paused")).toBe("flag");
    expect(status({ bytecode: `${base.bytecode}ff` }, "selfdestruct")).toBe("flag");
    expect(status({ bytecode: `${base.bytecode}f4` }, "delegatecall")).toBe("flag");
  });
  it("does not read push data as opcodes", () => expect(disassemble("0x60ff").opcodes.has(0xff)).toBe(false));
  it("caps the score at 100", () => expect(runRules({ ...base, paused: true, proxyKind: "EIP-1967", bytecode: base.bytecode + SELECTOR_RULES.map((r) => push4(r.signatures[0])).join("") }).score).toBe(100));
});

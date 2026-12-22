import { describe, expect, it } from "vitest";
import { createRequire } from "node:module";
import { fixedSupplyToken, tokenFactory } from "@ghostbyte/shared/artifacts";
// @ts-expect-error plain JavaScript build script
import { compileContracts } from "../scripts/solc-input.mjs";

const solc = createRequire(import.meta.url)("solc");

describe("explorer verification input", () => {
  it("is self-contained and reproduces the deployed bytecode", () => {
    const { input } = compileContracts();
    const output = JSON.parse(solc.compile(JSON.stringify(input))); // no import callback
    expect(`0x${output.contracts["TokenFactory.sol"].TokenFactory.evm.bytecode.object}`).toBe(tokenFactory.bytecode);
    expect(`0x${output.contracts["FixedSupplyToken.sol"].FixedSupplyToken.evm.bytecode.object}`).toBe(fixedSupplyToken.bytecode);
  });
});

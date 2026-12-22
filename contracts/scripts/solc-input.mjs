import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const solc = require("solc");
const root = (file) => fileURLToPath(new URL(`../src/${file}`, import.meta.url));

export const CONTRACTS = ["FixedSupplyToken", "TokenFactory", "VestingVault", "LogoRegistry", "StakingPool", "Treasury", "CommunityFactory"];
/** Exact compiler release in the form explorers expect, e.g. v0.8.30+commit.73712a01. */
export const COMPILER = `v${solc.version().match(/^\d+\.\d+\.\d+\+commit\.[0-9a-f]+/)[0]}`;

/**
 * Compiles the contracts and returns a self-contained standard JSON input, with every import inlined.
 * The same input is used to build the artifacts and to verify the source on the explorer.
 */
export function compileContracts() {
  const input = {
    language: "Solidity",
    sources: Object.fromEntries(CONTRACTS.map((n) => [`${n}.sol`, { content: readFileSync(root(`${n}.sol`), "utf8") }])),
    settings: {
      optimizer: { enabled: true, runs: 200 },
      evmVersion: "cancun",
      outputSelection: { "*": { "*": ["abi", "evm.bytecode.object", "evm.deployedBytecode.object", "evm.deployedBytecode.immutableReferences"] } },
    },
  };
  const imported = {};
  const findImport = (path) => {
    const contents = readFileSync(path.startsWith("@") ? require.resolve(path) : root(path.replace(/^\.\//, "")), "utf8");
    imported[path] = { content: contents };
    return { contents };
  };
  const output = JSON.parse(solc.compile(JSON.stringify(input), { import: findImport }));
  const errors = (output.errors ?? []).filter((e) => e.severity === "error");
  if (errors.length) throw new Error(errors.map((e) => e.formattedMessage).join("\n"));
  return { input: { ...input, sources: { ...input.sources, ...imported } }, output };
}

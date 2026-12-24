import { toFunctionSelector } from "viem";

export type Severity = "info" | "low" | "medium" | "high";
export type Status = "pass" | "flag" | "unavailable";
export type Finding = { id: string; title: string; severity: Severity; status: Status; weight: number; evidence: string; explanation: string; limitation: string };

export type Facts = {
  bytecode: string;
  implementation: { address: string; bytecode: string } | null;
  proxyKind: "EIP-1967" | "EIP-1967 beacon" | "EIP-1167" | null;
  owner: string | null;
  paused: boolean | null;
  erc20: { name: string | null; symbol: string | null; decimals: number | null; totalSupply: string | null };
};

/** Removes the trailing Solidity CBOR metadata so it is not decoded as opcodes. */
function stripMetadata(hex: string): string {
  if (hex.length < 8) return hex;
  const length = parseInt(hex.slice(-4), 16) * 2 + 4;
  const start = hex.length - length;
  return start > 0 && /^a[1-4]/.test(hex.slice(start, start + 2)) ? hex.slice(0, start) : hex;
}

export function disassemble(bytecode: string) {
  const hex = stripMetadata(bytecode.replace(/^0x/, "").toLowerCase());
  const opcodes = new Set<number>();
  const pushes = new Set<string>();
  for (let i = 0; i < hex.length; i += 2) {
    const op = parseInt(hex.slice(i, i + 2), 16);
    opcodes.add(op);
    if (op >= 0x60 && op <= 0x7f) {
      const size = (op - 0x5f) * 2;
      if (size >= 4 && size <= 8) pushes.add(hex.slice(i + 2, i + 2 + size).padStart(8, "0"));
      i += size;
    }
  }
  return { opcodes, pushes };
}

export const SELECTOR_RULES = [
  { id: "mint", title: "Supply can be increased", severity: "high", weight: 30, signatures: ["mint(address,uint256)", "mint(uint256)", "mintTo(address,uint256)"], explanation: "Someone may be able to create new tokens, which makes your tokens worth a smaller share.", limitation: "Who can use it is not checked. It may be limited or switched off." },
  { id: "blacklist", title: "Addresses can be blocked", severity: "high", weight: 25, signatures: ["blacklist(address)", "addBlacklist(address)", "addToBlacklist(address)", "setBlacklist(address,bool)", "blacklistAddress(address,bool)"], explanation: "Someone in control may be able to stop certain wallets from sending the token.", limitation: "Only common versions are recognised. Unusual ones can be missed." },
  { id: "fees", title: "Transfer fees can be changed", severity: "high", weight: 20, signatures: ["setFee(uint256)", "setFees(uint256,uint256)", "setTaxFeePercent(uint256)", "setTax(uint256)", "setSellFee(uint256)", "setBuyFee(uint256)"], explanation: "Someone can change the fee, which could leave you with much less when you sell.", limitation: "Only common versions are recognised. It does not check how high the fee can go." },
  { id: "pause", title: "Transfers can be paused", severity: "medium", weight: 15, signatures: ["pause()", "unpause()", "setPaused(bool)", "enableTrading()", "setTrading(bool)"], explanation: "Someone in control may be able to stop all sending or trading.", limitation: "Who can use it is not checked." },
  { id: "limits", title: "Transaction or wallet limits can be changed", severity: "medium", weight: 10, signatures: ["setMaxTxAmount(uint256)", "setMaxTxPercent(uint256)", "setMaxWalletSize(uint256)", "setMaxWallet(uint256)"], explanation: "Very low limits can make it hard to send or sell.", limitation: "Only common versions are recognised." },
  { id: "upgrade", title: "The token rules can be changed", severity: "high", weight: 20, signatures: ["upgradeTo(address)", "upgradeToAndCall(address,bytes)"], explanation: "Someone can replace the code, which changes how the token works.", limitation: "Who can change it, and how fast, is not checked." },
  { id: "withdraw", title: "Someone can take out assets", severity: "low", weight: 5, signatures: ["rescueTokens(address,uint256)", "withdraw()", "emergencyWithdraw()", "sweep(address)"], explanation: "Someone in control may be able to move money or tokens held by the token contract.", limitation: "This is often only used to return tokens sent by mistake." },
] as const;

export function runRules(facts: Facts): { findings: Finding[]; score: number } {
  const main = disassemble(facts.bytecode);
  const impl = facts.implementation ? disassemble(facts.implementation.bytecode) : null;
  const pushes = new Set([...main.pushes, ...(impl?.pushes ?? [])]);
  const hasOp = (op: number) => main.opcodes.has(op) || Boolean(impl?.opcodes.has(op));
  const unresolved = facts.proxyKind !== null && !impl;
  const findings: Finding[] = [];
  const add = (f: Omit<Finding, "weight"> & { weight: number }) => findings.push({ ...f, weight: f.status === "flag" ? f.weight : 0 });

  const { erc20 } = facts;
  const isErc20 = erc20.totalSupply !== null && ["transfer(address,uint256)", "approve(address,uint256)"].every((s) => pushes.has(toFunctionSelector(s).slice(2)));
  add({ id: "erc20", title: "Works like a normal token", severity: "medium", weight: 15, status: isErc20 ? "pass" : "flag", evidence: isErc20 ? "It has the basic token actions." : "Some basic token actions are missing.", explanation: "Checks that this address works like a standard token.", limitation: "Having an action does not prove it works correctly." });

  add({ id: "proxy", title: "Code is kept somewhere else", severity: "high", weight: 25, status: facts.proxyKind ? "flag" : "pass", evidence: facts.proxyKind ? `This token uses code from another address${facts.implementation ? `: ${facts.implementation.address}` : ""}.` : "The token uses its own code.", explanation: "The token runs code kept at another address, which can sometimes be swapped.", limitation: "Unusual setups can be missed. Some flagged tokens cannot actually be changed." });

  add({ id: "owner", title: "Someone still controls it", severity: "medium", weight: 10, status: facts.owner === null ? "unavailable" : /^0x0{40}$/i.test(facts.owner) ? "pass" : "flag", evidence: facts.owner === null ? "The token does not say who controls it." : /^0x0{40}$/i.test(facts.owner) ? "Control was given up. Nobody owns it." : `Controlled by ${facts.owner}.`, explanation: "The owner may be able to do things other holders cannot.", limitation: "Other hidden ways of control are not checked." });

  for (const rule of SELECTOR_RULES) {
    const hits = rule.signatures.filter((s) => pushes.has(toFunctionSelector(s).slice(2)));
    add({ id: rule.id, title: rule.title, severity: rule.severity, weight: rule.weight, status: hits.length ? "flag" : unresolved ? "unavailable" : "pass", evidence: hits.length ? `Found: ${hits.join(", ")}` : unresolved ? "The code at the other address could not be read." : "Not found in the code.", explanation: rule.explanation, limitation: rule.limitation });
  }

  add({ id: "paused", title: "Currently paused", severity: "high", weight: 20, status: facts.paused === null ? "unavailable" : facts.paused ? "flag" : "pass", evidence: facts.paused === null ? "The token does not say if it is paused." : facts.paused ? "It is paused right now." : "It is not paused.", explanation: "Shows whether sending is stopped right now.", limitation: "Only the usual way of pausing is checked." });
  add({ id: "selfdestruct", title: "Contract can delete itself", severity: "high", weight: 25, status: hasOp(0xff) ? "flag" : "pass", evidence: hasOp(0xff) ? "The code contains a delete command." : "No delete command found.", explanation: "An old command that can remove the contract or move its money.", limitation: "It may never actually be used, and this check can be wrong." });
  add({ id: "delegatecall", title: "Runs code from elsewhere", severity: "medium", weight: 10, status: facts.proxyKind ? "unavailable" : hasOp(0xf4) ? "flag" : "pass", evidence: facts.proxyKind ? "Already covered by the check above." : hasOp(0xf4) ? "The code can run code from another address." : "It does not run code from another address.", explanation: "Code from elsewhere could change this token's records.", limitation: "Normal, safe tokens can also show this." });

  return { findings, score: Math.min(100, findings.reduce((sum, f) => sum + f.weight, 0)) };
}

export const riskLabel = (score: number) => (score >= 60 ? "High risk signs" : score >= 25 ? "Look carefully" : score > 0 ? "Few risk signs" : "No known warning signs");

export function explain(score: number, findings: Finding[]): string[] {
  const flagged = findings.filter((f) => f.status === "flag").sort((a, b) => b.weight - a.weight);
  const missing = findings.filter((f) => f.status === "unavailable").length;
  return [
    flagged.length ? `${flagged.length} warning sign(s) found. Risk score: ${score} out of 100. Higher means more risk.` : `No warning signs found. Risk score: ${score} out of 100.`,
    ...flagged.slice(0, 4).map((f) => `${f.title}: ${f.explanation} What we found: ${f.evidence}`),
    ...(missing ? [`${missing} check(s) could not be done. That is not the same as passing.`] : []),
    "This is an automatic check, not a professional audit or a promise of safety.",
  ];
}

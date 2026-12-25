import type { Address, Hex, PublicClient } from "viem";
import { explorerApiUrl } from "@ghostbyte/shared/chain";
import data from "../../../packages/shared/src/verify-input.json";

type Range = { start: number; length: number };

/** Zeroes the immutable values, which differ between deployments of the same source. */
function mask(code: string, ranges: Range[]) {
  let hex = code.slice(2).toLowerCase();
  for (const { start, length } of ranges) hex = hex.slice(0, start * 2) + "0".repeat(length * 2) + hex.slice((start + length) * 2);
  return hex;
}
export const matchContract = (code: Hex) =>
  data.contracts.find((c) => c.code.length === code.length && mask(code, c.immutables) === mask(c.code, c.immutables))?.name ?? null;

/** Submits the source of a GHOSTBYTE contract to the explorer. Other contracts are refused. */
export async function verifyContract(client: PublicClient, address: Address, request: typeof fetch = fetch) {
  const code = await client.getCode({ address });
  const name = code ? matchContract(code) : null;
  if (!name) return { status: "unknown" as const };
  const api = explorerApiUrl(`/smart-contracts/${address}`);
  const current = await request(api, { signal: AbortSignal.timeout(8000), cache: "no-store" });
  if (current.ok && ((await current.json()) as { is_verified?: boolean }).is_verified) return { status: "verified" as const, name };
  const form = new FormData();
  form.append("compiler_version", data.compiler);
  form.append("contract_name", `${name}.sol:${name}`);
  form.append("license_type", "mit");
  form.append("autodetect_constructor_args", "true");
  form.append("files[0]", new Blob([JSON.stringify(data.input)], { type: "application/json" }), "input.json");
  const res = await request(`${api}/verification/via/standard-input`, { method: "POST", body: form, signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new Error(`Explorer answered ${res.status}`);
  return { status: "submitted" as const, name };
}

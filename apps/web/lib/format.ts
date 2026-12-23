import { formatUnits } from "viem";

export const amount = (value: bigint, decimals: number) => Number(formatUnits(value, decimals)).toLocaleString("en-US", { maximumFractionDigits: 4 });
export const percent = (part: bigint, whole: bigint) => (whole > 0n ? Number((part * 10_000n) / whole) / 100 : 0);
export const day = (ms: number) => new Date(ms).toLocaleDateString("en-US", { dateStyle: "medium", timeZone: "UTC" });
export const supplyText = (total: string | null, decimals: number | null) => (total && decimals !== null ? (BigInt(total) / 10n ** BigInt(decimals)).toLocaleString("en-US") : "Unavailable");

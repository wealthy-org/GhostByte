import type { ScanReport } from "@ghostbyte/scanner/scan";
import type { Alert, Snapshot } from "@ghostbyte/shared/types";

const FIELDS = [["owner", "Owner changed"], ["supply", "Total supply changed"], ["codeHash", "Contract code changed"], ["paused", "Pause state changed"], ["score", "Risk score changed"]] as const;

export const snapshotOf = (r: ScanReport): Snapshot => ({ owner: r.owner, supply: r.token.totalSupply, codeHash: r.codeHash, paused: r.paused, score: r.score, block: r.blockNumber });

export function detectChanges(address: string, name: string, before: Snapshot, after: Snapshot, time = new Date().toISOString()): Alert[] {
  return FIELDS.filter(([k]) => before[k] !== after[k]).map(([k, label]) => ({ key: `${address}:${k}:${after[k]}`, address, message: `${name}: ${label} (block ${after.block})`, time }));
}

/** Newest first, without repeating an alert that was already delivered. */
export const mergeAlerts = (existing: Alert[], fresh: Alert[], limit = 50) => [...fresh.filter((f) => !existing.some((e) => e.key === f.key)), ...existing].slice(0, limit);

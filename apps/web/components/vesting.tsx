"use client";
import { Lock, Plus, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { formatUnits, isAddress, parseUnits, type Abi, type Address } from "viem";
import { Button, Field, Panel } from "@ghostbyte/ui/ui";
import { vestingVault } from "@ghostbyte/shared/artifacts";
import { EXPLORER, VAULT_ADDRESS, short } from "@ghostbyte/shared/chain";
import { reader, tokenInfo, useTx } from "./tx";

export type PlanRow = { label: string; beneficiary: string; amount: string; cliff: number; vesting: number };
const abi = vestingVault.abi as Abi;
const MONTH = 30 * 86_400;
const blank: PlanRow = { label: "Recipient", beneficiary: "", amount: "", cliff: 0, vesting: 12 };

/** Locks tokens in the vault. As in the simulator, vesting starts when the cliff ends. */
export function LockForm({ preset, onDone }: { preset?: PlanRow[]; onDone?: () => void }) {
  const [token, setToken] = useState("");
  const [rows, setRows] = useState<PlanRow[]>(preset ?? [blank]);
  const { busy, send, approve, run, address } = useTx();
  const presetKey = JSON.stringify(preset?.map((p) => [p.amount, p.cliff, p.vesting]));
  // Keep typed beneficiaries when the simulator numbers change.
  useEffect(() => { if (preset) setRows((old) => preset.map((p, i) => ({ ...p, beneficiary: old[i]?.beneficiary ?? "" }))); }, [presetKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const set = (i: number, patch: Partial<PlanRow>) => setRows((list) => list.map((r, n) => (n === i ? { ...r, ...patch } : r)));

  if (!VAULT_ADDRESS) return <p className="text-sm text-mute">The vesting vault is not deployed yet.</p>;

  const lock = () => run("lock", async () => {
    const info = await tokenInfo(token.trim());
    const plans = rows.filter((r) => r.beneficiary.trim() || !preset).map((r) => {
      if (!isAddress(r.beneficiary.trim(), { strict: false })) throw new Error(`Enter a valid wallet address for ${r.label}.`);
      const amount = parseUnits(r.amount || "0", info.decimals);
      if (amount <= 0n) throw new Error(`Enter an amount for ${r.label}.`);
      if (!r.cliff && !r.vesting) throw new Error(`${r.label} has no cliff or vesting, so there is nothing to lock. Leave its wallet empty.`);
      return { beneficiary: r.beneficiary.trim() as Address, amount, cliff: BigInt(r.cliff * MONTH), duration: BigInt(r.vesting * MONTH) };
    });
    if (!plans.length) throw new Error("Add at least one recipient address.");
    await approve(info.address, VAULT_ADDRESS!, plans.reduce((sum, p) => sum + p.amount, 0n));
    const start = (await reader().getBlock()).timestamp;
    await send({ address: VAULT_ADDRESS!, abi, functionName: "lock", args: [info.address, start, plans] });
    onDone?.();
  }, "Tokens locked.");

  return (
    <div className="space-y-3">
      <Field label="Token address"><input className="field font-mono" placeholder="0x..." value={token} onChange={(e) => setToken(e.target.value)} /></Field>
      {rows.map((r, i) => (
        <div key={i} className="grid gap-2 border border-line p-3 sm:grid-cols-[1fr_9rem_6rem_6rem_auto]">
          <Field label={`${r.label} wallet`}><input className="field font-mono" placeholder={preset ? "Leave empty to skip" : "0x..."} value={r.beneficiary} onChange={(e) => set(i, { beneficiary: e.target.value })} /></Field>
          <Field label="Amount"><input className="field font-mono" inputMode="decimal" value={r.amount} readOnly={!!preset} onChange={(e) => set(i, { amount: e.target.value.replace(/[^\d.]/g, "") })} /></Field>
          <Field label="Cliff (mo)"><input type="number" min={0} max={60} className="field" value={r.cliff} readOnly={!!preset} onChange={(e) => set(i, { cliff: Math.max(0, Math.min(60, +e.target.value)) })} /></Field>
          <Field label="Vest (mo)"><input type="number" min={0} max={60} className="field" value={r.vesting} readOnly={!!preset} onChange={(e) => set(i, { vesting: Math.max(0, Math.min(60, +e.target.value)) })} /></Field>
          {!preset && rows.length > 1 && <button aria-label="Remove recipient" className="self-center text-mute hover:text-white" onClick={() => setRows(rows.filter((_, n) => n !== i))}><Trash2 className="size-4" /></button>}
        </div>
      ))}
      <p className="text-xs text-amber-200">Experimental and unaudited. Locking cannot be undone or revoked. A month counts as 30 days. Rebasing tokens are not supported. </p>
      <div className="flex flex-wrap gap-3">
        <Button loading={busy === "lock"} onClick={lock}><Lock className="size-4" />{address ? "Approve and lock" : "Connect wallet"}</Button>
        {!preset && rows.length < 20 && <Button variant="ghost" onClick={() => setRows([...rows, blank])}><Plus className="size-4" />Add recipient</Button>}
      </div>
    </div>
  );
}

type Row = { id: bigint; symbol: string; token: string; beneficiary: string; total: string; released: string; claimable: bigint; claimableText: string; start: number; end: number };

export function VestingPanel() {
  const [rows, setRows] = useState<Row[]>([]);
  const { busy, send, run, address } = useTx();

  const load = useCallback(async () => {
    if (!address || !VAULT_ADDRESS) return setRows([]);
    const read = <T,>(functionName: string, args: unknown[]) => reader().readContract({ address: VAULT_ADDRESS!, abi, functionName, args }) as Promise<T>;
    const [mine, funded] = await read<[bigint[], bigint[]]>("idsFor", [address]);
    const ids = [...new Set([...mine, ...funded])].slice(-30).reverse();
    setRows(await Promise.all(ids.map(async (id) => {
      const [s, vested] = await Promise.all([
        read<{ token: Address; beneficiary: Address; total: bigint; released: bigint; start: bigint; cliff: bigint; duration: bigint }>("schedule", [id]),
        read<bigint>("vested", [id]),
      ]);
      const info = await tokenInfo(s.token);
      const text = (v: bigint) => Number(formatUnits(v, info.decimals)).toLocaleString("en-US", { maximumFractionDigits: 4 });
      return { id, symbol: info.symbol, token: info.address, beneficiary: s.beneficiary, total: text(s.total), released: text(s.released), claimable: vested - s.released, claimableText: text(vested - s.released), start: Number(s.start) * 1000, end: Number(s.start + s.cliff + s.duration) * 1000 };
    })));
  }, [address]);
  useEffect(() => { load().catch(() => setRows([])); }, [load]);

  return (
    <div className="grid gap-4">
      <Panel><h3 className="mb-3 font-bold">Lock tokens</h3><LockForm onDone={load} /></Panel>
      <Panel>
        <h3 className="mb-2 font-bold">Your schedules</h3>
        {!rows.length && <p className="text-sm text-mute">{address ? "No schedules for this wallet." : "Connect a wallet to see schedules."}</p>}
        {rows.map((r) => (
          <div key={String(r.id)} className="flex flex-wrap items-center justify-between gap-3 border-t border-line py-3 text-sm">
            <span><span className="font-semibold">{r.total} <a className="text-neon" href={`${EXPLORER}/token/${r.token}`} target="_blank" rel="noreferrer">{r.symbol}</a></span> to <span className="font-mono">{short(r.beneficiary)}</span><span className="block text-xs text-mute">Released {r.released}. Claimable now {r.claimableText}. Starts {new Date(r.start).toLocaleDateString("en-US", { dateStyle: "medium" })}, ends {new Date(r.end).toLocaleDateString("en-US", { dateStyle: "medium" })}.</span></span>
            <Button variant="ghost" disabled={r.claimable === 0n} loading={busy === `r${r.id}`} onClick={() => run(`r${r.id}`, async () => { await send({ address: VAULT_ADDRESS!, abi, functionName: "release", args: [r.id] }); await load(); }, "Released.")}>Release</Button>
          </div>
        ))}
      </Panel>
    </div>
  );
}

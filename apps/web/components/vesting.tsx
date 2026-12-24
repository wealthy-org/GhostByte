"use client";
import { CircleCheck, ExternalLink, Lock, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { erc20Abi, formatUnits, isAddress, parseEventLogs, parseUnits, type Abi, type Address, type Hex } from "viem";
import { Button, Field, Panel } from "@ghostbyte/ui/ui";
import { vestingVault } from "@ghostbyte/shared/artifacts";
import { EXPLORER, VAULT_ADDRESS, short } from "@ghostbyte/shared/chain";
import { ShareButton } from "./share";
import { TokenPicker } from "./token-picker";
import { reader, tokenInfo, useTx } from "./tx";

export type PlanRow = { label: string; beneficiary: string; amount: string; cliff: number; vesting: number };
const abi = vestingVault.abi as Abi;
const MONTH = 30 * 86_400;
const blank: PlanRow = { label: "Recipient", beneficiary: "", amount: "", cliff: 0, vesting: 12 };
const day = (ms: number) => new Date(ms).toLocaleDateString("en-US", { dateStyle: "medium" });
const amountText = (v: bigint, decimals: number) => Number(formatUnits(v, decimals)).toLocaleString("en-US", { maximumFractionDigits: 4 });
const percent = (part: bigint, whole: bigint) => (whole > 0n ? Number((part * 10_000n) / whole) / 100 : 0);

/** What the chosen months mean as dates. */
function timeline({ cliff, vesting }: PlanRow) {
  const unlockStart = Date.now() + cliff * MONTH * 1000;
  const end = unlockStart + vesting * MONTH * 1000;
  if (!cliff && !vesting) return "Choose a waiting time or an unlock period.";
  const wait = cliff ? `Nothing unlocks until ${day(unlockStart)}, then ` : "";
  return vesting ? `${wait}${cliff ? "it unlocks" : "Unlocks"} gradually until ${day(end)}.` : `Everything unlocks on ${day(unlockStart)}.`;
}

type Token = { address: Address; symbol: string; decimals: number; supply: bigint; balance: bigint | null };
type Plan = { beneficiary: Address; amount: bigint; cliff: bigint; duration: bigint };
type Done = { token: Token; total: bigint; ids: bigint[]; hash: Hex };

/** Locks tokens in the vault. As in the simulator, vesting starts when the cliff ends. */
export function LockForm({ preset, onDone }: { preset?: PlanRow[]; onDone?: (ids: bigint[]) => void }) {
  const [token, setToken] = useState("");
  const [info, setInfo] = useState<Token | null>(null);
  const [problem, setProblem] = useState("");
  const [rows, setRows] = useState<PlanRow[]>(preset ?? [blank]);
  const [review, setReview] = useState<{ token: Token; plans: Plan[] } | null>(null);
  const [agreed, setAgreed] = useState(false);
  const [step, setStep] = useState("");
  const [done, setDone] = useState<Done | null>(null);
  const { busy, send, approve, run, address } = useTx();
  const presetKey = JSON.stringify(preset?.map((p) => [p.amount, p.cliff, p.vesting]));
  // Keep typed beneficiaries when the simulator numbers change.
  useEffect(() => { if (preset) setRows((old) => preset.map((p, i) => ({ ...p, beneficiary: old[i]?.beneficiary ?? "" }))); }, [presetKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const set = (i: number, patch: Partial<PlanRow>) => setRows((list) => list.map((r, n) => (n === i ? { ...r, ...patch } : r)));
  useEffect(() => { setReview(null); setAgreed(false); }, [token, rows, address]);

  const loadToken = useCallback(async (value: string): Promise<Token> => {
    const base = await tokenInfo(value);
    const read = (functionName: "totalSupply" | "balanceOf") =>
      reader().readContract({ address: base.address, abi: erc20Abi, functionName, args: functionName === "balanceOf" ? [address!] : undefined } as never) as Promise<bigint>;
    const [supply, balance] = await Promise.all([read("totalSupply"), address ? read("balanceOf") : null]);
    return { ...base, supply, balance };
  }, [address]);
  useEffect(() => {
    setInfo(null); setProblem("");
    const value = token.trim();
    if (value.length !== 42) return;
    let current = true;
    loadToken(value).then((t) => current && setInfo(t)).catch((e) => current && setProblem((e as Error).message));
    return () => { current = false; };
  }, [token, loadToken]);

  if (!VAULT_ADDRESS) return <p className="text-sm text-mute">Token locking is not available yet.</p>;

  const check = () => run("check", async () => {
    const found = await loadToken(token.trim());
    const plans = rows.filter((r) => r.beneficiary.trim() || !preset).map((r) => {
      if (!isAddress(r.beneficiary.trim(), { strict: false })) throw new Error(`Enter a valid wallet address for ${r.label}.`);
      const amount = parseUnits(r.amount || "0", found.decimals);
      if (amount <= 0n) throw new Error(`Enter an amount for ${r.label}.`);
      if (!r.cliff && !r.vesting) throw new Error(`${r.label} has no waiting time and no unlock period, so there is nothing to lock. Leave its wallet empty.`);
      return { beneficiary: r.beneficiary.trim() as Address, amount, cliff: BigInt(r.cliff * MONTH), duration: BigInt(r.vesting * MONTH) };
    });
    if (!plans.length) throw new Error("Add at least one recipient address.");
    if (plans.reduce((sum, p) => sum + p.amount, 0n) > found.balance!) throw new Error(`Your wallet holds only ${amountText(found.balance!, found.decimals)} ${found.symbol}.`);
    setReview({ token: found, plans }); setAgreed(false);
  }, "Check the summary, then lock.");

  const lock = () => run("lock", async () => {
    const { token: t, plans } = review!;
    const total = plans.reduce((sum, p) => sum + p.amount, 0n);
    setStep("Step 1 of 2: allow the amount in your wallet");
    await approve(t.address, VAULT_ADDRESS!, total);
    setStep("Step 2 of 2: lock in your wallet");
    const start = (await reader().getBlock()).timestamp;
    const receipt = await send({ address: VAULT_ADDRESS!, abi, functionName: "lock", args: [t.address, start, plans] });
    const ids = parseEventLogs({ abi: vestingVault.abi, logs: receipt.logs, eventName: "Locked" }).map((l) => l.args.id);
    setDone({ token: t, total, ids, hash: receipt.transactionHash });
    // Cleared, so the same lock cannot be sent twice by accident.
    setToken(""); setRows(preset ?? [blank]); setReview(null);
    onDone?.(ids);
  }, "Tokens locked.").finally(() => setStep(""));

  if (done) {
    const share = percent(done.total, done.token.supply);
    return (
      <div className="space-y-3 py-3 text-center">
        <CircleCheck className="mx-auto size-12 text-neon" />
        <h4 className="text-lg font-bold break-words">{amountText(done.total, done.token.decimals)} {done.token.symbol} locked ({share}% of supply)</h4>
        <p className="text-xs text-mute">Testnet only, not professionally audited. Anyone can check this lock on the blockchain.</p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          {done.ids.map((id) => (
            <span key={String(id)} className="flex flex-wrap items-center gap-2">
              <Button variant="ghost" href={`/lock/${id}`}>Lock #{String(id)}</Button>
              <ShareButton path={`/lock/${id}`} card={`lock/${id}`} text={`${done.token.symbol} tokens are locked in the GHOSTBYTE vesting vault on Robinhood Chain testnet.`} />
            </span>
          ))}
          <a className="inline-flex items-center gap-2 text-sm underline" href={`${EXPLORER}/tx/${done.hash}`} target="_blank" rel="noreferrer">View transaction<ExternalLink className="size-4" /></a>
          <Button variant="ghost" onClick={() => setDone(null)}>Lock more</Button>
        </div>
      </div>
    );
  }

  const unit = info?.symbol ?? "tokens";
  return (
    <div className="space-y-3">
      <Field label="Token address" error={problem || undefined}><input className="field font-mono" placeholder="0x..." value={token} onChange={(e) => setToken(e.target.value)} /></Field>
      <div className="flex flex-wrap items-center gap-3">
        <TokenPicker onPick={setToken} />
        {info && <p className="text-xs text-mute">{info.balance === null ? `${info.symbol}. Connect a wallet to see your balance.` : `Balance: ${amountText(info.balance, info.decimals)} ${info.symbol}`}</p>}
      </div>
      {rows.map((r, i) => {
        let share: number | null = null;
        try { if (info && r.amount) share = percent(parseUnits(r.amount, info.decimals), info.supply); } catch { /* not a number yet */ }
        const others = rows.reduce((sum, o, n) => { try { return n === i || !info ? sum : sum + parseUnits(o.amount || "0", info.decimals); } catch { return sum; } }, 0n);
        return (
          <div key={i} className="space-y-2 border border-line p-3">
            <div className="grid gap-2 sm:grid-cols-[1fr_10rem_6rem_6rem_auto]">
              <Field label={`${r.label} wallet`}><input className="field font-mono" placeholder={preset ? "Leave empty to skip" : "0x..."} value={r.beneficiary} onChange={(e) => set(i, { beneficiary: e.target.value })} /></Field>
              <Field label="Amount" hint={share === null ? undefined : `= ${share}% of supply`}><input className="field font-mono" inputMode="decimal" value={r.amount} readOnly={!!preset} onChange={(e) => set(i, { amount: e.target.value.replace(/[^\d.]/g, "") })} /></Field>
              <Field label="Wait first (months)"><input type="number" min={0} max={60} title="Months during which nothing unlocks" className="field" value={r.cliff} readOnly={!!preset} onChange={(e) => set(i, { cliff: Math.max(0, Math.min(60, +e.target.value)) })} /></Field>
              <Field label="Then unlock over (months)"><input type="number" min={0} max={60} title="Months over which the tokens then unlock bit by bit" className="field" value={r.vesting} readOnly={!!preset} onChange={(e) => set(i, { vesting: Math.max(0, Math.min(60, +e.target.value)) })} /></Field>
              {!preset && rows.length > 1 && <button aria-label="Remove recipient" className="self-center text-mute hover:text-white" onClick={() => setRows(rows.filter((_, n) => n !== i))}><Trash2 className="size-4" /></button>}
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
              {address && <button className="underline hover:text-neon" onClick={() => set(i, { beneficiary: address })}>Use my wallet</button>}
              {!preset && info?.balance != null && <button className="underline hover:text-neon" onClick={() => set(i, { amount: formatUnits(info.balance! > others ? info.balance! - others : 0n, info.decimals) })}>Max</button>}
              <span className="text-mute">{timeline(r)}</span>
            </div>
          </div>
        );
      })}
      <div className="border border-amber-300/40 p-3 text-xs text-amber-200">
        <p className="text-sm font-semibold">Locking cannot be undone or revoked.</p>
        <ul className="mt-1 list-disc space-y-0.5 pl-4">
          <li>Wait first: nothing can be taken out during these months.</li>
          <li>Then unlock over: tokens become available bit by bit.</li>
          <li>A month counts as 30 days.</li>
          <li>Experimental, not professionally audited.</li>
          <li>Tokens whose balance changes by itself do not work here.</li>
        </ul>
      </div>
      {review ? (
        <div className="space-y-3 border border-neon/50 p-3 text-sm">
          <h4 className="font-bold">Review your lock</h4>
          <p className="font-mono text-xs break-all text-mute">{review.token.symbol}: {review.token.address}</p>
          <ul className="space-y-1">{review.plans.map((p, i) => <li key={i}><b>{amountText(p.amount, review.token.decimals)} {review.token.symbol}</b> ({percent(p.amount, review.token.supply)}%) to <span className="font-mono">{short(p.beneficiary, 6)}</span>. <span className="text-mute">{timeline({ ...blank, cliff: Number(p.cliff) / MONTH, vesting: Number(p.duration) / MONTH })}</span></li>)}</ul>
          <label className="flex gap-3"><input type="checkbox" className="mt-1 accent-[#03fadb]" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />I understand this cannot be undone.</label>
          <p className="text-xs text-mute">{step || "Your wallet will ask twice: first to allow the amount, then to lock it. If you already allowed it, it asks once."}</p>
          <div className="flex flex-wrap gap-3">
            <Button loading={busy === "lock"} disabled={!agreed} onClick={lock}><Lock className="size-4" />Approve and lock</Button>
            <Button variant="ghost" disabled={busy === "lock"} onClick={() => setReview(null)}>Edit</Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-3">
          <Button loading={busy === "check"} onClick={check}><Lock className="size-4" />{address ? `Review ${unit === "tokens" ? "" : unit + " "}lock` : "Connect wallet"}</Button>
          {!preset && rows.length < 20 && <Button variant="ghost" onClick={() => setRows([...rows, blank])}><Plus className="size-4" />Add recipient</Button>}
        </div>
      )}
    </div>
  );
}

type Schedule = { token: Address; funder: Address; beneficiary: Address; total: bigint; released: bigint; start: bigint; cliff: bigint; duration: bigint };
type Row = { id: bigint; symbol: string; decimals: number; beneficiary: Address; total: bigint; released: bigint; claimable: bigint; next: number; end: number };

export function VestingPanel() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [failed, setFailed] = useState("");
  const [released, setReleased] = useState<{ id: bigint; text: string; symbol: string; hash: Hex } | null>(null);
  const { busy, send, run, address } = useTx();

  /** `expect` lists new ids that a slow RPC node may not show yet. */
  const load = useCallback(async (expect: bigint[] = []) => {
    setFailed("");
    if (!address || !VAULT_ADDRESS) return setRows([]);
    const read = <T,>(functionName: string, args: unknown[]) => reader().readContract({ address: VAULT_ADDRESS!, abi, functionName, args }) as Promise<T>;
    try {
      let ids: bigint[] = [];
      for (let attempt = 0; attempt < 5; attempt++) {
        const [mine, funded] = await read<[bigint[], bigint[]]>("idsFor", [address]);
        ids = [...new Set([...mine, ...funded])];
        if (expect.every((id) => ids.includes(id))) break;
        await new Promise((resolve) => setTimeout(resolve, 1000));
      }
      const newest = [...new Set([...expect, ...ids.sort((a, b) => Number(b - a))])].slice(0, 30);
      const results = await Promise.allSettled(newest.map(async (id): Promise<Row> => {
        const [s, vested] = await Promise.all([read<Schedule>("schedule", [id]), read<bigint>("vested", [id])]);
        const info = await tokenInfo(s.token);
        return { id, symbol: info.symbol, decimals: info.decimals, beneficiary: s.beneficiary, total: s.total, released: s.released, claimable: vested - s.released, next: Number(s.start + s.cliff) * 1000, end: Number(s.start + s.cliff + s.duration) * 1000 };
      }));
      const good = results.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []));
      setRows(good);
      if (good.length < newest.length) setFailed(`${newest.length - good.length} lock(s) could not be loaded.`);
    } catch { setRows((old) => old ?? []); setFailed("Could not load your locks."); }
  }, [address]);
  useEffect(() => { setRows(null); void load(); }, [load]);

  return (
    <div className="grid gap-4">
      <Panel><h3 className="mb-3 font-bold">Lock tokens</h3><LockForm onDone={(ids) => void load(ids)} /></Panel>
      <Panel>
        <div className="mb-2 flex items-center justify-between gap-3"><h3 className="font-bold">Your locks</h3>{address && <button className="text-xs underline hover:text-neon" onClick={() => void load()}>Refresh</button>}</div>
        {failed && <p role="alert" className="mb-2 text-sm text-amber-200">{failed} <button className="underline" onClick={() => void load()}>Retry</button></p>}
        {released && (
          <div className="mb-3 flex flex-wrap items-center gap-3 border border-neon/40 p-3 text-sm">
            <span>Released {released.text} {released.symbol} to the recipient.</span>
            <a className="underline" href={`${EXPLORER}/tx/${released.hash}`} target="_blank" rel="noreferrer">Transaction</a>
            <ShareButton path={`/lock/${released.id}`} card={`release/${released.id}`} text={`Released ${released.text} ${released.symbol} from a GHOSTBYTE vesting lock on Robinhood Chain testnet.`} />
          </div>
        )}
        {rows === null ? <div className="skeleton h-16" />
          : !rows.length && !failed && <p className="text-sm text-mute">{address ? "No locks for this wallet yet." : "Connect a wallet to see your locks."}</p>}
        {rows?.length ? <p className="mb-2 text-xs text-mute">Release sends the unlocked tokens to the recipient. Anyone can press it, but the tokens always go to the recipient.</p> : null}
        {rows?.map((r) => (
          <div key={String(r.id)} className="space-y-2 border-t border-line py-3 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span><Link className="font-semibold hover:text-neon" href={`/lock/${r.id}`}>{amountText(r.total, r.decimals)} <span className="text-neon">{r.symbol}</span></Link> to <span className="font-mono">{short(r.beneficiary)}</span></span>
              <Button variant="ghost" disabled={r.claimable === 0n} loading={busy === `r${r.id}`} onClick={() => run(`r${r.id}`, async () => {
                const receipt = await send({ address: VAULT_ADDRESS!, abi, functionName: "release", args: [r.id] });
                const amount = parseEventLogs({ abi: vestingVault.abi, logs: receipt.logs, eventName: "Released" })[0]?.args.amount ?? r.claimable;
                setReleased({ id: r.id, text: amountText(amount, r.decimals), symbol: r.symbol, hash: receipt.transactionHash });
                await load();
              }, "Released.")}>Release {amountText(r.claimable, r.decimals)} {r.symbol}</Button>
            </div>
            <Progress released={percent(r.released, r.total)} claimable={percent(r.claimable, r.total)} />
            <p className="text-xs text-mute">Released {amountText(r.released, r.decimals)}. Ready now {amountText(r.claimable, r.decimals)}. {Date.now() < r.next ? `Next unlock: ${day(r.next)}. ` : Date.now() < r.end ? "Next unlock: continuous, a little more every second. " : ""}Fully unlocked {day(r.end)}.</p>
          </div>
        ))}
      </Panel>
    </div>
  );
}

/** Released, ready to release, and still locked. */
export const Progress = ({ released, claimable }: { released: number; claimable: number }) => (
  <div className="flex h-2 overflow-hidden bg-line" role="img" aria-label={`${released}% released, ${claimable}% ready, the rest locked`}>
    <div className="bg-neon" style={{ width: `${released}%` }} />
    <div className="bg-neon/40" style={{ width: `${claimable}%` }} />
  </div>
);

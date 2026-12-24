"use client";
import { Landmark, Layers, Vote } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { erc20Abi, formatEther, formatUnits, isAddress, parseEther, parseUnits, zeroAddress, type Abi, type Address } from "viem";
import { Button, Field, Panel, api } from "@ghostbyte/ui/ui";
import { communityFactory, stakingPool, treasury } from "@ghostbyte/shared/artifacts";
import { COMMUNITY_ADDRESS, EXPLORER, short } from "@ghostbyte/shared/chain";
import { TokenPicker } from "./token-picker";
import { reader, tokenInfo, useTx } from "./tx";

const factoryAbi = communityFactory.abi as Abi;
const poolAbi = stakingPool.abi as Abi;
const govAbi = treasury.abi as Abi;
const STATES = ["Voting open", "Passed, waiting 3 days", "Ready to carry out", "Did not pass", "Done", "Expired"];

type Community = { id: number; creator: Address; token: Address; pool: Address; treasury: Address; symbol: string };
type Detail = {
  creatorStake: bigint; supply: bigint; creatorBalance: bigint;
  decimals: number; totalStaked: bigint; staked: bigint; earned: bigint; balance: bigint; ratePerDay: bigint; finish: number;
  treasuryToken: bigint; treasuryEth: bigint;
  proposals: { id: number; to: Address; asset: Address; amount: bigint; description: string; deadline: number; forVotes: bigint; againstVotes: bigint; quorum: bigint; state: number; voted: boolean }[];
};
const read = <T,>(address: Address, abi: Abi, functionName: string, args: unknown[] = []) => reader().readContract({ address, abi, functionName, args }) as Promise<T>;
const amountText = (value: bigint, decimals: number) => Number(formatUnits(value, decimals)).toLocaleString("en-US", { maximumFractionDigits: 4 });

async function listCommunities(): Promise<Community[]> {
  const count = Number(await read<bigint>(COMMUNITY_ADDRESS!, factoryAbi, "count"));
  const ids = Array.from({ length: Math.min(count, 30) }, (_, i) => count - 1 - i);
  return Promise.all(ids.map(async (id) => {
    const c = await read<Omit<Community, "id" | "symbol">>(COMMUNITY_ADDRESS!, factoryAbi, "community", [BigInt(id)]);
    const symbol = await tokenInfo(c.token).then((t) => t.symbol).catch(() => "TOKEN");
    return { ...c, id, symbol };
  }));
}

async function readDetail(c: Community, wallet: Address | null): Promise<Detail> {
  const who = wallet ?? zeroAddress;
  const { decimals } = await tokenInfo(c.token);
  const balanceOf = (owner: Address) => reader().readContract({ address: c.token, abi: erc20Abi, functionName: "balanceOf", args: [owner] });
  const [totalStaked, staked, earned, balance, rate, finish, treasuryToken, treasuryEth, count] = await Promise.all([
    read<bigint>(c.pool, poolAbi, "totalStaked"), read<bigint>(c.pool, poolAbi, "staked", [who]), read<bigint>(c.pool, poolAbi, "earned", [who]),
    balanceOf(who), read<bigint>(c.pool, poolAbi, "rewardRate"), read<bigint>(c.pool, poolAbi, "periodFinish"),
    balanceOf(c.treasury), reader().getBalance({ address: c.treasury }), read<bigint>(c.treasury, govAbi, "proposalCount"),
  ]);
  const proposals = await Promise.all(Array.from({ length: Math.min(Number(count), 20) }, (_, i) => Number(count) - 1 - i).map(async (id) => {
    const [p, state, voted] = await Promise.all([
      read<{ to: Address; asset: Address; amount: bigint; description: string; deadline: number; forVotes: bigint; againstVotes: bigint; quorum: bigint }>(c.treasury, govAbi, "proposal", [BigInt(id)]),
      read<number>(c.treasury, govAbi, "state", [BigInt(id)]),
      read<boolean>(c.treasury, govAbi, "hasVoted", [BigInt(id), who]),
    ]);
    return { ...p, id, state, voted };
  }));
  const [creatorStake, creatorBalance, supply] = await Promise.all([
    read<bigint>(c.pool, poolAbi, "staked", [c.creator]), balanceOf(c.creator),
    reader().readContract({ address: c.token, abi: erc20Abi, functionName: "totalSupply" }),
  ]);
  const active = Number(finish) * 1000 > Date.now();
  return { creatorStake, creatorBalance, supply, decimals, totalStaked, staked, earned, balance, ratePerDay: active ? (rate * 86_400n) / 10n ** 18n : 0n, finish: Number(finish) * 1000, treasuryToken, treasuryEth, proposals };
}

function Manage({ community: c }: { community: Community }) {
  const [d, setD] = useState<Detail | null>(null);
  const [form, setForm] = useState({ stake: "", reward: "", days: "30", deposit: "", to: "", amount: "", asset: "token", description: "" });
  const { busy, send, approve, run, address } = useTx();
  const load = useCallback(() => readDetail(c, address).then(setD).catch(() => setD(null)), [c, address]);
  const [top, setTop] = useState<{ account: Address | null; stake: string; total: string; complete: boolean } | null>(null);
  const staked = d?.totalStaked;
  useEffect(() => { api<NonNullable<typeof top>>(`/api/pools/${c.pool}/top`).then(setTop).catch(() => setTop(null)); }, [c.pool, staked]);
  useEffect(() => { setD(null); load(); }, [load]);
  const field = (key: keyof typeof form) => ({ className: "field font-mono", value: form[key], onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm((f) => ({ ...f, [key]: e.target.value })) });
  if (!d) return <Panel><div className="skeleton h-32" /></Panel>;

  const units = (value: string) => { const v = parseUnits(value || "0", d.decimals); if (v <= 0n) throw new Error("Enter an amount."); return v; };
  const act = (label: string, task: () => Promise<unknown>) => run(label, async () => { await task(); await load(); });
  const button = (label: string, text: string, task: () => Promise<unknown>, disabled = false) => <Button variant="ghost" disabled={disabled} loading={busy === label} onClick={() => act(label, task)}>{text}</Button>;
  const show = (v: bigint) => `${amountText(v, d.decimals)} ${c.symbol}`;

  const share = (part: bigint, whole: bigint) => (whole > 0n ? Number((part * 1000n) / whole) / 10 : 0);
  const stakeShare = share(d.creatorStake, d.totalStaked);
  const heldShare = share(d.creatorStake + d.creatorBalance, d.supply);

  // Voting power is stake. Quorum is 4% of total supply.
  const topStake = top && BigInt(top.stake) > d.creatorStake ? BigInt(top.stake) : d.creatorStake;
  const topShare = share(topStake, d.totalStaked);
  const alone = topShare > 50 && topStake >= (d.supply * 4n) / 100n;
  const byCreator = d.creatorStake === topStake;

  return (
    <>
      <Panel className={stakeShare > 50 || heldShare > 50 || alone ? "!border-amber-300/60" : ""}>
        <h3 className="mb-1 font-bold">Who can decide</h3>
        <p className="text-sm font-semibold">{d.totalStaked ? `Top holder controls ${topShare}% of votes` : "Nothing is staked yet."}</p>
        <p className="text-xs text-mute">The creator holds {heldShare}% of total supply and {stakeShare}% of the stake.{top && !top.complete ? " Only recent stakers were checked." : ""}{!top && d.totalStaked ? " Other stakers could not be checked." : ""}</p>
        {alone ? <p className="mt-2 text-sm text-amber-200">⚠ One wallet can pass votes alone. It controls {topShare}% of the voting power.</p>
          : heldShare > 50 ? <p className="mt-2 text-sm text-amber-200">⚠ The creator holds most of the supply and can stake it to win every vote.</p> : null}
      </Panel>
      <Panel>
        <h3 className="mb-1 flex items-center gap-2 font-bold"><Layers className="size-4 text-neon" />Staking</h3>
        <p className="mb-3 text-xs text-mute">Total staked {show(d.totalStaked)}. Yours {show(d.staked)}. Wallet {show(d.balance)}. Rewards: {d.ratePerDay ? `${show(d.ratePerDay)} per day, shared, until ${new Date(d.finish).toLocaleDateString("en-US", { dateStyle: "medium" })}` : "none active"}.</p>
        <div className="flex flex-wrap items-end gap-3">
          <Field label="Amount"><input inputMode="decimal" {...field("stake")} /></Field>
          {button("stake", "Stake", async () => { const v = units(form.stake); await approve(c.token, c.pool, v); await send({ address: c.pool, abi: poolAbi, functionName: "stake", args: [v] }); })}
          {button("unstake", "Unstake", () => send({ address: c.pool, abi: poolAbi, functionName: "unstake", args: [units(form.stake)] }), !d.staked)}
          {button("claim", `Collect reward ${show(d.earned)}`, () => send({ address: c.pool, abi: poolAbi, functionName: "claim" }), !d.earned)}
        </div>
        {address === c.creator && <div className="mt-4 flex flex-wrap items-end gap-3 border-t border-line pt-3">
          <Field label="Add rewards"><input inputMode="decimal" {...field("reward")} /></Field>
          <Field label="Over days"><input inputMode="numeric" {...field("days")} /></Field>
          {button("fund", "Fund rewards", async () => { const v = units(form.reward); await approve(c.token, c.pool, v); await send({ address: c.pool, abi: poolAbi, functionName: "fund", args: [v, BigInt(Math.max(1, Number(form.days) || 0)) * 86_400n] }); })}
        </div>}
        {address !== c.creator && <p className="mt-3 text-xs text-mute">Only the community creator can add rewards.</p>}
      </Panel>
      <Panel>
        <h3 className="mb-1 flex items-center gap-2 font-bold"><Landmark className="size-4 text-neon" />Community fund</h3>
        <p className="mb-3 text-xs text-mute">Holds {show(d.treasuryToken)} and {formatEther(d.treasuryEth)} ETH at <a className="underline" href={`${EXPLORER}/address/${c.treasury}`} target="_blank" rel="noreferrer">{short(c.treasury)}</a>. Money can only leave after a vote passes.</p>
        {((alone && byCreator) || heldShare > 50) && <p className="mb-3 text-sm text-amber-200">The creator can pass votes alone and move up to 10% of this treasury every 7 days. Only donate what you are willing to lose.</p>}
        {alone && !byCreator && <p className="mb-3 text-sm text-amber-200">One wallet can pass votes alone and move up to 10% of this treasury every 7 days. Only donate what you are willing to lose.</p>}
        <div className="flex flex-wrap items-end gap-3">
          <Field label={`Deposit ${c.symbol}`}><input inputMode="decimal" {...field("deposit")} /></Field>
          {button("deposit", "Deposit", () => send({ address: c.token, abi: erc20Abi, functionName: "transfer", args: [c.treasury, units(form.deposit)] }))}
        </div>
      </Panel>
      <Panel>
        <h3 className="mb-1 flex items-center gap-2 font-bold"><Vote className="size-4 text-neon" />Voting</h3>
        <p className="mb-3 text-xs text-mute">To make a proposal you need 1% of all staked tokens. Voting lasts 3 days, and the votes cast must add up to at least 4% of all tokens. If it passes, there is a 3 day wait, then you have 14 days to carry it out. Each time, at most 10% of the fund can be sent, and only once every 7 days.</p>
        <div className="grid gap-3 sm:grid-cols-[1fr_8rem_8rem]">
          <Field label="Send to"><input placeholder="0x..." {...field("to")} /></Field>
          <Field label="Amount"><input inputMode="decimal" {...field("amount")} /></Field>
          <Field label="Asset"><select {...field("asset")}><option value="token">{c.symbol}</option><option value="eth">ETH</option></select></Field>
        </div>
        <div className="mt-3 flex flex-wrap items-end gap-3">
          <div className="min-w-0 flex-1"><Field label="Reason"><input maxLength={140} {...field("description")} /></Field></div>
          {button("propose", "Propose", async () => {
            if (!isAddress(form.to, { strict: false })) throw new Error("Enter a valid recipient address.");
            if (!form.description.trim()) throw new Error("Give a reason.");
            await send({ address: c.treasury, abi: govAbi, functionName: "propose", args: [form.to, form.asset === "eth" ? zeroAddress : c.token, form.asset === "eth" ? parseEther(form.amount || "0") : units(form.amount), form.description.trim()] });
          })}
        </div>
        {d.proposals.map((p) => (
          <div key={p.id} className="mt-3 border-t border-line pt-3 text-sm">
            <p className="font-semibold break-words">#{p.id} {p.description}</p>
            <p className="text-xs text-mute">Send {p.asset === zeroAddress ? `${formatEther(p.amount)} ETH` : p.asset.toLowerCase() === c.token.toLowerCase() ? show(p.amount) : `${p.amount} units of another token (${p.asset})`} to <span className="font-mono break-all">{p.to}</span></p>
            <p className="text-xs text-mute">{STATES[p.state]}. For {amountText(p.forVotes, d.decimals)}, against {amountText(p.againstVotes, d.decimals)}, minimum votes needed {amountText(p.quorum, d.decimals)}. Voting ends {new Date(Number(p.deadline) * 1000).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}.</p>
            <div className="mt-2 flex gap-3">
              {p.state === 0 && !p.voted && <>{button(`y${p.id}`, "Vote yes", () => send({ address: c.treasury, abi: govAbi, functionName: "vote", args: [BigInt(p.id), true] }))}{button(`n${p.id}`, "Vote no", () => send({ address: c.treasury, abi: govAbi, functionName: "vote", args: [BigInt(p.id), false] }))}</>}
              {p.state === 2 && button(`x${p.id}`, "Carry out", () => send({ address: c.treasury, abi: govAbi, functionName: "execute", args: [BigInt(p.id)] }))}
            </div>
          </div>
        ))}
      </Panel>
    </>
  );
}

export function Communities() {
  const [list, setList] = useState<Community[] | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [token, setToken] = useState("");
  const { busy, send, run } = useTx();
  const load = useCallback(() => (COMMUNITY_ADDRESS ? listCommunities().then(setList).catch(() => setList([])) : Promise.resolve()), []);
  useEffect(() => { load(); }, [load]);
  if (!COMMUNITY_ADDRESS) return <Panel><p className="text-sm text-mute">Staking and voting are not available yet.</p></Panel>;
  const current = list?.find((c) => c.id === selected);

  return (
    <div className="grid gap-4">
      <Panel>
        <h3 className="mb-1 font-bold">Communities</h3>
        <p className="mb-3 text-xs text-mute">A community is a place to stake one token and share a fund that members vote on. Anyone can create one for any token, so check who created it before you put tokens in. Experimental, not professionally audited.</p>
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-0 flex-1"><Field label="Token address"><input className="field font-mono" placeholder="0x..." value={token} onChange={(e) => setToken(e.target.value)} /></Field></div>
          <TokenPicker onPick={setToken} />
          <Button loading={busy === "create"} onClick={() => run("create", async () => { const info = await tokenInfo(token.trim()); await send({ address: COMMUNITY_ADDRESS!, abi: factoryAbi, functionName: "create", args: [info.address] }); setToken(""); await load(); }, "Community created.")}>Create community</Button>
        </div>
        {list === null ? <div className="skeleton mt-3 h-10" /> : list.map((c) => (
          <button key={c.id} onClick={() => setSelected(c.id)} className={`mt-2 flex w-full flex-wrap justify-between gap-2 border p-2 text-left text-sm ${selected === c.id ? "border-neon" : "border-line"}`}>
            <span className="font-semibold">{c.symbol} <span className="font-mono text-xs text-mute">{short(c.token)}</span></span><span className="text-xs text-mute">created by <span className="font-mono">{short(c.creator)}</span></span>
          </button>
        ))}
        {list?.length === 0 && <p className="mt-3 text-sm text-mute">No communities yet.</p>}
      </Panel>
      {current && <Manage key={current.id} community={current} />}
    </div>
  );
}

"use client";
import { AnimatePresence, motion } from "motion/react";
import { Coins, ArrowLeft, ArrowRight, Check, CircleCheck, ExternalLink, ImagePlus, Rocket, ScanSearch, WandSparkles } from "lucide-react";
import { useState } from "react";
import { AfterLaunch } from "@/components/after-launch";
import { ShareButton } from "@/components/share";
import { getAddress, parseEventLogs, type Address, type Hex } from "viem";
import { NO_LAUNCHES, track, useStored, type LaunchRecord } from "@/components/storage";
import { useToast } from "@/components/toast";
import { Button, Field, PageHeader, Panel, api } from "@ghostbyte/ui/ui";
import { errorText, useWallet } from "@/components/wallet";
import { fixedSupplyToken, tokenFactory } from "@ghostbyte/shared/artifacts";
import { CHAIN_ID, EXPLORER, FACTORY_ADDRESS, LOGOS_ADDRESS, feeCeiling, short } from "@ghostbyte/shared/chain";
import { runRules } from "@ghostbyte/scanner/rules";
import { emptyDraft, validateDraft, type TokenDraft } from "@ghostbyte/shared/schema";

const STEPS = ["Describe", "Details", "Check", "Create"];
type Estimate = { gas: string; costEth: string; blockNumber: string };

// Run the same rules on the exact code this wizard deploys.
const review = runRules({ bytecode: fixedSupplyToken.deployedBytecode, implementation: null, proxyKind: null, owner: null, paused: null, erc20: { name: "x", symbol: "x", decimals: 18, totalSupply: "1" } });

export default function Launch() {
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [prompt, setPrompt] = useState("");
  const [notes, setNotes] = useState<string[]>([]);
  const [draft, setDraft] = useState<TokenDraft>(emptyDraft);
  const [image, setImage] = useState("");
  const [touched, setTouched] = useState(false);
  const [estimate, setEstimate] = useState<Estimate | null>(null);
  const [busy, setBusy] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [pending, setPending] = useState<Hex | null>(null);
  const [done, setDone] = useState<{ token: Address; hash: Hex } | null>(null);
  const [history, setHistory] = useStored<LaunchRecord[]>("launches", NO_LAUNCHES);
  const wallet = useWallet();
  const toast = useToast();
  const errors = validateDraft(draft);

  const go = (next: number) => { setDir(next > step ? 1 : -1); setStep(next); };
  const update = (key: keyof TokenDraft, value: string) => { setDraft((d) => ({ ...d, [key]: value })); setEstimate(null); setAgreed(false); };

  const assist = async () => {
    setBusy("draft");
    try {
      const result = await api<{ draft: TokenDraft; notes: string[]; provider: string }>("/api/ai/draft", { description: prompt });
      setDraft(result.draft); setNotes([...result.notes, result.provider === "rules" ? "Filled in by simple built-in logic (not AI). Check every field." : `Drafted by ${result.provider}. Check every field.`]); setEstimate(null); setAgreed(false); go(1);
    } catch (e) { toast(errorText(e), "error"); }
    setBusy("");
  };
  const validate = async () => {
    setTouched(true);
    if (Object.keys(errors).length) return toast("Fix the highlighted fields first.", "error");
    go(2);
    setBusy("estimate");
    try { setEstimate(await api<Estimate>("/api/simulations", draft)); track("simulate"); }
    catch (e) { toast(errorText(e), "error"); }
    setBusy("");
  };

  const finish = async (hash: Hex) => {
    const clients = wallet.clients();
    if (!clients) throw new Error("Reconnect your wallet, then check the transaction again.");
    const receipt = await clients.reader.waitForTransactionReceipt({ hash, timeout: 120_000 });
    if (receipt.status !== "success") { setPending(null); throw new Error("The network rejected the transaction, so no token was created. Try again."); }
    const token = FACTORY_ADDRESS
      ? parseEventLogs({ abi: tokenFactory.abi, logs: receipt.logs, eventName: "TokenLaunched" })[0].args.token
      : getAddress(receipt.contractAddress!);
    setDone({ token, hash }); setPending(null);
    setHistory((list) => [{ token, name: draft.name, symbol: draft.symbol, txHash: hash, wallet: wallet.address!, time: new Date().toISOString() }, ...list]);
    track("launch"); toast("Your token is live on Robinhood Chain.", "success");
  };

  const deploy = async () => {
    const clients = wallet.clients();
    if (!clients) return wallet.open();
    if (wallet.wrongChain) return wallet.switchChain();
    setBusy("sign");
    try {
      const supply = BigInt(draft.supply) * 10n ** 18n;
      const account = wallet.address!;
      const { wallet: signer, reader } = clients;
      if ((await reader.getChainId()) !== CHAIN_ID) throw new Error("Your wallet is on the wrong network. Switch to Robinhood Chain mainnet.");
      let hash: Hex;
      if (FACTORY_ADDRESS) {
        const { request } = await reader.simulateContract({ account, address: FACTORY_ADDRESS, abi: tokenFactory.abi, functionName: "launch", args: [draft.name, draft.symbol, supply, draft.metadataURI] });
        hash = await signer.writeContract({ ...request, ...(await feeCeiling(reader)) } as typeof request);
      } else {
        hash = await signer.deployContract({ account, chain: signer.chain, abi: fixedSupplyToken.abi, bytecode: fixedSupplyToken.bytecode, args: [draft.name, draft.symbol, supply, account], ...(await feeCeiling(reader)) });
      }
      setPending(hash); setBusy("confirm");
      await finish(hash);
    } catch (e) { toast(errorText(e), "error"); }
    setBusy("");
  };
  const recheck = async () => { setBusy("confirm"); try { await finish(pending!); } catch (e) { toast(errorText(e), "error"); } setBusy(""); };

  const reset = () => { setDone(null); setDraft(emptyDraft); setPrompt(""); setNotes([]); setImage(""); setTouched(false); setAgreed(false); setEstimate(null); go(0); };
  const show = (k: keyof TokenDraft) => (touched || draft[k] ? errors[k] : undefined);
  const supplyText = /^\d+$/.test(draft.supply) ? BigInt(draft.supply).toLocaleString("en-US") : "-";

  return (
    <>
      <PageHeader icon={Rocket} title="Ghost Launch" text="Create a token with a fixed total supply. No new tokens can be made later, there is no fee on transfers, and nobody controls it. All tokens go to your wallet." />
      <ol className="mb-6 flex gap-2">
        {STEPS.map((s, i) => (
          <li key={s} className="flex-1">
            <div className="h-1 bg-line"><motion.div className="h-full bg-neon" animate={{ width: done || i <= step ? "100%" : "0%" }} transition={{ duration: 0.5 }} /></div>
            <span className={`mt-2 flex items-center gap-1 text-xs ${i <= step ? "text-white" : "text-mute"}`}>{(i < step || done) && <Check className="size-3 text-neon" />}{s}</span>
          </li>
        ))}
      </ol>

      <div className="grid items-start gap-4 lg:grid-cols-[1.6fr_1fr]">
        <AnimatePresence mode="wait" custom={dir} initial={false}>
          <motion.div key={done ? "done" : step} custom={dir} initial={{ opacity: 0, x: dir * 50 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: dir * -50 }} transition={{ duration: 0.28 }}>
            <Panel>
              {done ? (
                <div className="py-6 text-center">
                  <motion.div initial={{ scale: 0, rotate: -180 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring" }}><CircleCheck className="mx-auto size-16 text-neon" /></motion.div>
                  <h2 className="mt-3 text-2xl font-bold break-words">{draft.name} ({draft.symbol}) is live on Robinhood Chain</h2>
                  <p className="mt-2 font-mono text-xs break-all text-mute">{done.token}</p>
                  <AfterLaunch token={done.token} image={image} />
                  <div className="mt-5 flex flex-wrap justify-center gap-3">
                    <Button href={`/app/scanner?address=${done.token}`}><ScanSearch className="size-4" />Scan it</Button>
                    <ShareButton path={`/token/${done.token}`} card={`token/${done.token}`} text={`I just launched $${draft.symbol} on Robinhood Chain with @GhostByte 👻`} />
                    <Button variant="ghost" href={`/token/${done.token}`}>Token page</Button>
                    <a className="inline-flex items-center gap-2 text-sm underline" href={`${EXPLORER}/tx/${done.hash}`} target="_blank" rel="noreferrer">View transaction<ExternalLink className="size-4" /></a>
                    <Button variant="ghost" onClick={reset}>Launch another</Button>
                  </div>
                </div>
              ) : step === 0 ? (
                <div className="space-y-4">
                  <h2 className="flex items-center gap-2 text-lg font-bold"><WandSparkles className="size-5 text-neon" />Launch Assistant</h2>
                  <p className="text-sm text-mute">Describe the token in one sentence. The assistant drafts the fields with AI, or with simple built-in logic if AI is unavailable. You can edit all of them. Do not type personal or secret information.</p>
                  <textarea aria-label="Token description" rows={4} maxLength={600} className="field resize-none" placeholder="A token called Night Owl, symbol OWL, with 5 million supply" value={prompt} onChange={(e) => setPrompt(e.target.value)} />
                  <div className="flex flex-wrap gap-3"><Button disabled={!prompt.trim()} loading={busy === "draft"} onClick={assist}><WandSparkles className="size-4" />Draft my token</Button><Button variant="ghost" onClick={() => go(1)}>Fill in manually</Button></div>
                </div>
              ) : step === 1 ? (
                <div className="space-y-4">
                  {notes.map((n) => <motion.p key={n} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} className="border-l-2 border-amber-300 pl-3 text-xs text-amber-100">{n}</motion.p>)}
                  <Field label="Token name" error={show("name")}><input className="field" value={draft.name} onChange={(e) => update("name", e.target.value)} placeholder="Night Owl" /></Field>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Symbol" error={show("symbol")}><input className="field font-mono" value={draft.symbol} maxLength={11} onChange={(e) => update("symbol", e.target.value.toUpperCase())} placeholder="OWL" /></Field>
                    <Field label="Total supply" error={show("supply")} hint={`${supplyText} tokens`}><input className="field font-mono" inputMode="numeric" value={draft.supply} onChange={(e) => update("supply", e.target.value.replace(/\D/g, ""))} /></Field>
                  </div>
                  <details className="border border-line p-3" open={!!draft.metadataURI}>
                    <summary className="cursor-pointer text-sm text-mute">Advanced options</summary>
                    <div className="mt-3"><Field label="Project info link (optional)" error={show("metadataURI")} hint="A link to a file with your token's description, website and socials (ipfs:// or https://). Leave it empty if you do not have one. It cannot be changed after deploy."><input className="field" value={draft.metadataURI} onChange={(e) => update("metadataURI", e.target.value.trim())} placeholder="Leave empty" /></Field></div>
                  </details>
                  <label className="flex cursor-pointer items-center gap-3 border border-dashed border-line p-3 text-sm text-mute transition hover:border-neon"><ImagePlus className="size-5 text-neon" />{LOGOS_ADDRESS ? "Token logo (PNG or JPG). You can save it on the blockchain after creating the token." : "Token logo preview (PNG or JPG, stays in your browser)"}
                    <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (!f) return; if (f.size > 1_000_000) return toast("Choose an image under 1 MB.", "error"); const r = new FileReader(); r.onload = () => setImage(String(r.result)); r.readAsDataURL(f); }} />
                  </label>
                  <div className="flex justify-between gap-3"><Button variant="ghost" onClick={() => go(0)}><ArrowLeft className="size-4" />Back</Button><Button onClick={validate}>Check and continue<ArrowRight className="size-4" /></Button></div>
                </div>
              ) : step === 2 ? (
                <div className="space-y-4">
                  <h2 className="text-lg font-bold">Cost estimate</h2>
                  {busy === "estimate" ? <div className="skeleton h-16" /> : estimate ? (
                    <dl className="grid grid-cols-3 gap-3 text-sm">{[["Work needed (gas)", Number(estimate.gas).toLocaleString("en-US")], ["Network fee (ETH)", Number(estimate.costEth).toFixed(7)], ["Checked at block", estimate.blockNumber]].map(([k, v]) => <div key={k} className="border border-line p-3"><dt className="text-xs text-mute">{k}</dt><dd className="font-mono break-all">{v}</dd></div>)}</dl>
                  ) : <p className="text-sm text-amber-200">We could not estimate the fee. Your wallet will still show it before you confirm. <button className="underline" onClick={validate}>Retry</button></p>}
                  <h2 className="text-lg font-bold">Safety check</h2>
                  <p className="text-xs text-mute">Automatic check of the token code. Risk score: {review.score} out of 100 (lower is better). This is not a professional audit.</p>
                  <ul className="grid gap-1.5 sm:grid-cols-2">{review.findings.filter((f) => f.status === "pass" && f.id !== "erc20").map((f, i) => <motion.li key={f.id} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.07 }} className="flex items-center gap-2 text-sm"><CircleCheck className="size-4 shrink-0 text-neon" />Not found: {f.title}</motion.li>)}</ul>
                  <div className="flex justify-between gap-3"><Button variant="ghost" onClick={() => go(1)}><ArrowLeft className="size-4" />Edit</Button><Button onClick={() => go(3)}>Continue<ArrowRight className="size-4" /></Button></div>
                </div>
              ) : (
                <div className="space-y-4">
                  <h2 className="text-lg font-bold">Confirm and create</h2>
                  <dl className="divide-y divide-line text-sm">{[["Name", draft.name], ["Symbol", draft.symbol], ["Supply", supplyText], ["Recipient", wallet.address ? short(wallet.address, 6) : "Connect a wallet"], ["Created by", FACTORY_ADDRESS ? `GHOSTBYTE contract ${short(FACTORY_ADDRESS)}` : "Your wallet, directly"], ["Network", "Robinhood Chain mainnet"]].map(([k, v]) => <div key={k} className="flex justify-between gap-4 py-2"><dt className="text-mute">{k}</dt><dd className="min-w-0 text-right font-mono break-words">{v}</dd></div>)}</dl>
                  <label className="flex gap-3 text-sm"><input type="checkbox" className="mt-1 accent-[#03fadb]" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />I checked these details. This cannot be undone, and it costs a small network fee in real ETH.</label>
                  {pending && <p className="text-xs break-all text-mute">Sent, waiting for the network: <a className="underline" href={`${EXPLORER}/tx/${pending}`} target="_blank" rel="noreferrer">{pending}</a></p>}
                  <div className="flex justify-between gap-3">
                    <Button variant="ghost" disabled={!!busy || !!pending} onClick={() => go(2)}><ArrowLeft className="size-4" />Back</Button>
                    {pending ? <Button loading={busy === "confirm"} onClick={recheck}>{busy ? "Waiting for confirmation" : "Check transaction"}</Button>
                      : <Button disabled={!!wallet.address && !wallet.wrongChain && !agreed} loading={busy === "sign"} onClick={deploy}>{!wallet.address ? "Connect wallet" : wallet.wrongChain ? "Switch network" : busy ? "Confirm in wallet" : "Create token"}</Button>}
                  </div>
                </div>
              )}
            </Panel>
          </motion.div>
        </AnimatePresence>

        <motion.div whileHover={{ rotate: -1, scale: 1.015 }}>
          <Panel className="text-center">
            <p className="text-xs text-mute">Live preview</p>
            <motion.div key={image} initial={{ rotateY: 90 }} animate={{ rotateY: 0 }} className="hex mx-auto mt-4 grid size-24 place-items-center bg-neon font-display text-3xl font-bold text-ink">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {image ? <img src={image} alt="Token logo preview" className="size-full object-cover" /> : <Coins className="size-7" aria-hidden />}
            </motion.div>
            <h3 className="mt-3 text-xl font-bold break-words">{draft.name || "Your token"}</h3>
            <p className="font-mono text-sm text-neon">{draft.symbol || "SYMBOL"}</p>
            <p className="mt-2 text-sm break-all text-mute">{supplyText} supply</p>
          </Panel>
        </motion.div>
      </div>

      {history.length > 0 && (
        <Panel className="mt-6">
          <h2 className="mb-2 font-bold">Your launch history</h2>
          {history.map((h) => <div key={h.txHash} className="flex flex-wrap justify-between gap-2 border-t border-line py-2 text-sm"><span>{h.name} <span className="text-neon">{h.symbol}</span></span><a className="flex items-center gap-1 font-mono text-xs underline" href={`/token/${h.token}`}>{short(h.token, 6)}</a></div>)}
        </Panel>
      )}
    </>
  );
}

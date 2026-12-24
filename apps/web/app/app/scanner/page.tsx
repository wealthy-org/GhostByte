"use client";
import { motion } from "motion/react";
import { BellPlus, Download, ExternalLink, ScanSearch, Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { byStatus, FindingRow, Gauge, ScanForm, useScan } from "@/components/scan-view";
import { NO_WATCHED, track, useStored, type Watched } from "@/components/storage";
import { ShareButton } from "@/components/share";
import { useWallet } from "@/components/wallet";
import { useToast } from "@/components/toast";
import { Button, Empty, PageHeader, Panel, api } from "@ghostbyte/ui/ui";
import { EXPLORER, short } from "@ghostbyte/shared/chain";
import type { ScanReport } from "@ghostbyte/scanner/scan";

export default function Scanner() {
  const { report, loading, error, run } = useScan();
  return (
    <>
      <PageHeader icon={ScanSearch} title="Ghost AI Scanner" text="Check a token for warning signs, explained in simple words." />
      <ScanForm run={run} loading={loading} error={error} />
      {report ? <Report key={report.id + report.scannedAt} report={report} /> : !loading && <Panel><Empty icon={ScanSearch} title="No report yet">Paste a Robinhood Chain Testnet token address to get started.</Empty></Panel>}
    </>
  );
}

function Report({ report: r }: { report: ScanReport }) {
  const [text, setText] = useState<{ provider: string; paragraphs: string[] } | null>(null);
  const [busy, setBusy] = useState(false);
  const [watched, setWatched] = useStored<Watched[]>("watched", NO_WATCHED);
  const toast = useToast();
  const { address } = useWallet();
  const top = useRef<HTMLDivElement>(null);
  // On a phone the form fills the screen, so bring the result into view.
  useEffect(() => { if (window.innerWidth < 768) top.current?.scrollIntoView({ behavior: "smooth", block: "start" }); }, []);
  const watching = watched.some((w) => w.address.toLowerCase() === r.address.toLowerCase());

  const explain = async () => {
    setBusy(true);
    try { setText(await api<{ provider: string; paragraphs: string[] }>("/api/ai/explain", { scanId: r.id })); }
    catch (e) { toast((e as Error).message, "error"); }
    setBusy(false);
  };
  const watch = () => {
    setWatched((list) => [...list, { address: r.address, name: r.token.symbol ?? short(r.address), snapshot: { owner: r.owner, supply: r.token.totalSupply, codeHash: r.codeHash, paused: r.paused, score: r.score, block: r.blockNumber } }]);
    track("watch"); toast("Added to watchlist.", "success");
  };
  const download = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(r, null, 2)], { type: "application/json" }));
    Object.assign(document.createElement("a"), { href: url, download: `ghostbyte-${r.id}.json` }).click();
    URL.revokeObjectURL(url);
  };
  const supply = r.token.totalSupply && r.token.decimals !== null ? (BigInt(r.token.totalSupply) / 10n ** BigInt(r.token.decimals)).toLocaleString("en-US") : "Unavailable";

  return (
    <motion.div ref={top} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="scroll-mt-20 space-y-4">
      <div className="grid gap-4 md:grid-cols-[16rem_1fr]">
        <Panel><Gauge score={r.score} unavailable={r.findings.filter((x) => x.status === "unavailable").length} /></Panel>
        <Panel className="min-w-0">
          <h2 className="text-xl font-bold break-words">{r.token.name ?? "Unnamed token"} <span className="text-neon">{r.token.symbol}</span></h2>
          <a href={`${EXPLORER}/address/${r.address}`} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 font-mono text-xs break-all text-mute underline">{r.address}<ExternalLink className="size-3 shrink-0" /></a>
          <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">{[["Total supply", supply], ["Block", r.blockNumber], ["Time (UTC)", r.blockTime.replace("T", " ").slice(0, 19)], ["Code published", r.sourceVerified === null ? "Unavailable" : r.sourceVerified ? "Yes" : "No"], ["Controlled by", r.owner ? short(r.owner) : r.fixedSupply ? "Nobody (GHOSTBYTE token)" : "Could not tell"], ["Trading pool", !r.liquidity.available ? "Unavailable" : r.liquidity.pools.length ? `${r.liquidity.weth.toLocaleString("en-US", { maximumFractionDigits: 3 })} WETH` : "None found"]].map(([k, v]) => <div key={k} className="min-w-0"><dt className="text-xs text-mute">{k}</dt><dd className="font-mono break-all">{v}</dd></div>)}</dl>
          <div className="mt-4 flex flex-wrap gap-2"><Button loading={busy} onClick={explain}><Sparkles className="size-4" />Explain</Button><Button variant="ghost" disabled={watching} onClick={watch}><BellPlus className="size-4" />{watching ? "Watching" : "Watch"}</Button><Button variant="ghost" onClick={download}><Download className="size-4" />Download data</Button>
            <ShareButton path={`/report/${r.id}`} card={`report/${r.id}`} text={`GHOSTBYTE rule check of ${r.token.symbol ?? "a contract"} on Robinhood Chain testnet. Not an audit. Do your own research.`} /></div>
        </Panel>
      </div>
      {!!r.warnings?.length && (
        <Panel>
          <h3 className="mb-2 font-bold text-amber-200">Check before you trust it</h3>
          <ul className="space-y-1 text-sm">{r.warnings.map((w) => <li key={w}>{w}</li>)}</ul>
          <p className="mt-2 text-xs text-mute">These warnings are not counted in the score, but they matter.</p>
        </Panel>
      )}
      {text && <Panel><h3 className="mb-2 flex items-center gap-2 font-bold"><Sparkles className="size-4 text-neon" />In plain language</h3><p className="mb-3 text-xs text-mute">{text.provider === "rules" ? "Template-based summary of the rule results. No AI model was used." : `Written by ${text.provider} from the rule results. AI can be wrong. The score comes from fixed checks, not from AI.`}</p>{text.paragraphs.map((p, i) => <motion.p key={i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.25 }} className="mb-2 text-sm break-words">{p}</motion.p>)}</Panel>}
      {r.liquidity.available && r.liquidity.pools.length > 0 && (
        <Panel>
          <h3 className="mb-1 font-bold">Liquidity pools</h3>
          <p className="mb-3 text-xs text-mute">{r.liquidity.source}, at the scan block. Balances are not the same as tradable depth.</p>
          {r.liquidity.pools.map((p) => (
            <a key={p.address} href={`${EXPLORER}/address/${p.address}`} target="_blank" rel="noreferrer" className="flex flex-wrap justify-between gap-x-4 border-t border-line py-2 text-sm hover:text-neon">
              <span className="font-mono">{short(p.address)} <span className="text-xs text-mute">{p.venue}{p.kind === "v3" ? `, fee ${p.fee / 10_000}%` : ""}</span></span>
              <span className="font-mono">{Number(p.weth).toLocaleString("en-US", { maximumFractionDigits: 3 })} WETH + {Number(p.token).toLocaleString("en-US", { maximumFractionDigits: 2 })} {r.token.symbol}</span>
            </a>
          ))}
        </Panel>
      )}
      {r.sourceReview && (
        <Panel>
          <h3 className="mb-1 font-bold">Published code</h3>
          <p className="mb-3 text-xs text-mute">Text checks on {r.sourceReview.files} explorer-verified file(s) of <span className="font-mono">{short(r.sourceReview.address)}</span>. A match is something to read more carefully, not proof of a problem. It does not change the score.</p>
          {r.sourceReview.notes.length === 0 && <p className="text-sm">Nothing unusual was found in the published code.</p>}
          {r.sourceReview.notes.map((n) => <div key={n.title} className="border-t border-line py-2 text-sm"><p className="font-semibold">{n.title}</p><p className="font-mono text-xs break-words text-mute">{n.detail}</p></div>)}
        </Panel>
      )}
      <div className="space-y-2">{byStatus(r.findings).map((f, i) => <FindingRow key={f.id} finding={f} index={i} />)}</div>
      <Panel>
        <h3 className="font-bold">Who holds the most</h3>
        <p className="mb-3 text-xs text-mute">{r.holders.source}</p>
        {r.holders.available ? r.holders.top.map((h) => <div key={h.address} className="mb-2"><div className="flex justify-between font-mono text-xs"><span>{short(h.address, 6)}{h.isContract ? " (contract)" : ""}{address?.toLowerCase() === h.address.toLowerCase() ? <b className="text-neon"> This is your wallet</b> : ""}</span><span>{h.share}%</span></div><div className="h-1.5 bg-line"><motion.div className="h-full bg-neon" initial={{ width: 0 }} whileInView={{ width: `${Math.min(100, h.share)}%` }} viewport={{ once: true }} transition={{ duration: 0.9 }} /></div></div>) : <p className="text-sm">Unavailable for this token.</p>}
      </Panel>
      <Panel className="text-xs text-mute"><h3 className="mb-2 text-sm font-bold text-white">Where this comes from, and what it cannot tell you</h3>{[...r.sources, ...r.limitations].map((s) => <p key={s}>{s}</p>)}<p className="mt-2 break-all">Code fingerprint: {r.codeHash}</p><p>Scanned: {r.scannedAt}</p></Panel>
    </motion.div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EXPLORER, short } from "@ghostbyte/shared/chain";
import { riskLabel } from "@ghostbyte/scanner/rules";
import { Button, Panel } from "@ghostbyte/ui/ui";
import { ShareButton } from "@/components/share";
import { TokenIcon } from "@/components/token-icon";
import { amount, day, percent, supplyText } from "@/lib/format";
import { tokenData } from "@/lib/public-data";

export const dynamic = "force-dynamic";
export const maxDuration = 30;
type Props = { params: Promise<{ address: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const t = await tokenData((await params).address);
  const title = t ? `${t.report.token.name} (${t.report.token.symbol})` : "Token not found";
  return { title, openGraph: { title }, twitter: { card: "summary_large_image", title } };
}

export default async function TokenPage({ params }: Props) {
  const t = await tokenData((await params).address);
  if (!t) notFound();
  const { report: r, launch, locks, logo, info } = t;
  const locked = locks?.reduce((sum, l) => sum + l.total - l.released, 0n);
  const supply = BigInt(r.token.totalSupply ?? "0");
  return (
    <div className="space-y-4">
      <p className="text-xs text-amber-200">Testnet · anyone can launch a token. A listing is not an endorsement.</p>
      <Panel>
        <div className="flex flex-wrap items-center gap-4">
          <TokenIcon address={t.address} image={logo} />
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-bold break-words">{r.token.name ?? "Unnamed"} <span className="text-neon">{r.token.symbol}</span></h1>
            <a className="font-mono text-xs break-all text-mute underline" href={`${EXPLORER}/address/${t.address}`} target="_blank" rel="noreferrer">{t.address}</a>
          </div>
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
          {[["Total supply", supplyText(r.token.totalSupply, r.token.decimals)], ["Launched with GHOSTBYTE", launch ? day(Date.parse(launch.time)) : "Not made with GHOSTBYTE"],
            ["Locked", locked === undefined ? "Unavailable" : `${percent(locked, supply)}%`], ["WETH in trading pools", !r.liquidity.available ? "Unavailable" : r.liquidity.pools.length ? r.liquidity.weth.toFixed(3) : "No pool"]]
            .map(([k, v]) => <div key={k}><dt className="text-xs text-mute">{k}</dt><dd className="font-mono">{v}</dd></div>)}
        </dl>
        {info && <p className="mt-3 text-sm break-all">Project info from the creator, not checked by GHOSTBYTE: {info.startsWith("https://") ? <a className="underline" href={info} target="_blank" rel="noreferrer nofollow">{info}</a> : <span className="font-mono">{info}</span>}</p>}
        <div className="mt-4 flex flex-wrap gap-3">
          <Button href={`/app/scanner?address=${t.address}`}>Scan it</Button>
          <ShareButton path={`/token/${t.address}`} card={`token/${t.address}`} text={`${r.token.symbol} on Robinhood Chain testnet. Rule check, not an audit.`} />
        </div>
      </Panel>
      <Panel>
        <h2 className="font-bold">{riskLabel(r.score)} · {r.score}/100</h2>
        <p className="text-xs text-mute">Automatic check at block {r.blockNumber}. This is not a professional audit.</p>
        {r.warnings.length > 0 && <ul className="mt-3 space-y-1 border-l-2 border-amber-300 pl-3 text-sm text-amber-200">{r.warnings.map((w) => <li key={w}>{w}</li>)}</ul>}
      </Panel>
      <Panel>
        <h2 className="mb-2 font-bold">Locked tokens</h2>
        {locks === null ? <p className="text-sm text-mute">Unavailable right now.</p> : !locks.length ? <p className="text-sm text-mute">No tokens are locked with GHOSTBYTE.</p>
          : locks.map((l) => <Link key={l.id} href={`/lock/${l.id}`} className="flex flex-wrap justify-between gap-3 border-t border-line py-2 text-sm hover:text-neon"><span>{amount(l.total, l.decimals)} {l.symbol} to <span className="font-mono">{short(l.beneficiary)}</span></span><span className="text-mute">{percent(l.released, l.total)}% released, ends {day(l.end)}</span></Link>)}
      </Panel>
      <Panel>
        <h2 className="mb-2 font-bold">Top holders</h2>
        {!r.holders.available ? <p className="text-sm text-mute">Unavailable.</p> : r.holders.top.map((h) => <div key={h.address} className="flex justify-between border-t border-line py-1.5 font-mono text-xs"><span>{short(h.address, 6)}{h.isContract ? " (contract)" : ""}</span><span>{h.share}%</span></div>)}
      </Panel>
    </div>
  );
}

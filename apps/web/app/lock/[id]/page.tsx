import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EXPLORER, short } from "@ghostbyte/shared/chain";
import { Button, Panel } from "@ghostbyte/ui/ui";
import { ShareButton } from "@/components/share";
import { amount, day, percent } from "@/lib/format";
import { lockData } from "@/lib/public-data";

export const dynamic = "force-dynamic";
export const maxDuration = 30;
type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const l = await lockData((await params).id);
  const title = l ? `${amount(l.total, l.decimals)} ${l.symbol} locked` : "Lock not found";
  return { title, openGraph: { title }, twitter: { card: "summary_large_image", title } };
}

export default async function LockPage({ params }: Props) {
  const l = await lockData((await params).id);
  if (!l) notFound();
  const released = percent(l.released, l.total);
  const ready = percent(l.claimable, l.total);
  const address = (a: string) => <a className="underline" href={`${EXPLORER}/address/${a}`} target="_blank" rel="noreferrer">{short(a, 6)}</a>;
  return (
    <Panel>
      <p className="text-xs text-mute">Lock #{l.id} · read from the blockchain just now · testnet, not professionally audited</p>
      <h1 className="mt-2 text-2xl font-bold break-words">{amount(l.total, l.decimals)} <span className="text-neon">{l.symbol}</span> locked</h1>
      <p className="text-sm text-mute">{percent(l.total, l.supply)}% of total supply</p>
      <div className="mt-4 flex h-2 overflow-hidden bg-line" role="img" aria-label={`${released}% released, ${ready}% ready`}><div className="bg-neon" style={{ width: `${released}%` }} /><div className="bg-neon/40" style={{ width: `${ready}%` }} /></div>
      <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
        {([["Released", `${amount(l.released, l.decimals)} ${l.symbol} (${released}%)`], ["Ready to release", `${amount(l.claimable, l.decimals)} ${l.symbol}`], ["Started", day(l.start)], ["First unlock", day(l.unlockStart)], ["Fully unlocked", day(l.end)],
          ["Recipient", address(l.beneficiary)], ["Locked by", address(l.funder)], ["Held by contract", address(l.vault)]] as const).map(([k, v]) => <div key={k}><dt className="text-xs text-mute">{k}</dt><dd className="font-mono">{v}</dd></div>)}
      </dl>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <ShareButton path={`/lock/${l.id}`} card={`lock/${l.id}`} text={`${l.symbol} tokens are locked in the GHOSTBYTE vesting vault on Robinhood Chain testnet.`} />
        <Button variant="ghost" href={`/token/${l.token}`}>Token page</Button>
        <Link className="text-sm underline" href="/app/blocks">Release tokens</Link>
      </div>
    </Panel>
  );
}

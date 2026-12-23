"use client";
import { AnimatePresence, motion } from "motion/react";
import { Bell, ExternalLink, Rocket, ScanSearch } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { NO_LAUNCHES, useStored, type LaunchRecord } from "@/components/storage";
import { useWallet } from "@/components/wallet";
import { TokenIcon } from "@/components/token-icon";
import { Button, Empty, Panel, api } from "@ghostbyte/ui/ui";
import { EXPLORER, short } from "@ghostbyte/shared/chain";
import type { Launch } from "@ghostbyte/shared/types";

type Row = { logo?: string; token: string; name: string; symbol: string; time: string; txHash: string; status: string };

/** Launches saved on this device, plus factory events created by the connected wallet. */
export function LaunchList() {
  const [saved] = useStored<LaunchRecord[]>("launches", NO_LAUNCHES);
  const { address } = useWallet();
  const [events, setEvents] = useState<Launch[]>([]);

  useEffect(() => {
    api<{ launches: Launch[] }>("/api/launches").then((d) => setEvents(d.launches)).catch(() => {});
  }, []);

  const rows = new Map<string, Row>();
  for (const l of saved) rows.set(l.token.toLowerCase(), { ...l, status: "Saved on this device" });
  for (const e of events) {
    const key = e.token.toLowerCase();
    if (rows.has(key) || (address && e.creator.toLowerCase() === address.toLowerCase())) {
      rows.set(key, { token: e.token, name: e.name, symbol: e.symbol, time: e.time, txHash: e.txHash, logo: (e as Launch & { logo?: string }).logo, status: e.confirmed ? "Confirmed" : "Pending confirmations" });
    }
  }
  const list = [...rows.values()].sort((a, b) => Date.parse(b.time) - Date.parse(a.time));

  return (
    <section aria-labelledby="launches-title" className="mt-12">
      <h2 id="launches-title" className="mb-4 text-lg font-bold">Your launches {(address || list.length > 0) && <span className="text-neon">{list.length}</span>}</h2>
      <Panel>
        {!list.length ? (
          <Empty icon={Rocket} title={address ? "No launches yet" : "Connect a wallet to see your launches"}><p className="mb-4">{address ? "Your testnet tokens will appear here after you deploy them." : "Without a wallet, only launches saved on this device are listed."}</p><Button href="/app/launch">Launch a token</Button></Empty>
        ) : (
          <ul>
            <AnimatePresence initial={false}>
              {list.map((r, i) => (
                <motion.li key={r.token} initial={{ opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line py-3 last:border-0">
                  <TokenIcon address={r.token} image={r.logo} />
                  <Link href={`/token/${r.token}`} className="min-w-0 flex-1 basis-48 hover:text-neon">
                    <span className="block truncate font-semibold">{r.name} <span className="text-neon">{r.symbol}</span></span>
                    <span className="block font-mono text-xs text-mute">{short(r.token, 6)}</span>
                    <span className="block text-xs text-mute">{r.status}, {new Date(r.time).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}</span>
                  </Link>
                  <span className="flex gap-4 text-xs">
                    <Link href={`/app/scanner?address=${r.token}`} className="flex items-center gap-1.5 hover:text-neon"><ScanSearch className="size-4 text-neon" />Scan</Link>
                    <Link href="/app/alerts" className="flex items-center gap-1.5 hover:text-neon"><Bell className="size-4 text-neon" />Alerts</Link>
                    <a href={`${EXPLORER}/tx/${r.txHash}`} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 hover:text-neon"><ExternalLink className="size-4 text-neon" />Explorer</a>
                  </span>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        )}
      </Panel>
    </section>
  );
}

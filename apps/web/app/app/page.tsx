"use client";
import { Box, Fuel, Trophy, Rocket } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { formatGwei } from "viem";
import { LaunchList } from "@/components/launch-list";
import { MODULES } from "@/components/modules";
import { useWallet } from "@/components/wallet";
import { NO_ACTIVITY, NO_LAUNCHES, missions, useStored, type Activity, type LaunchRecord } from "@/components/storage";
import { Counter, PageHeader, Panel, Reveal } from "@ghostbyte/ui/ui";
import { publicClient } from "@ghostbyte/shared/chain";

export default function Dashboard() {
  const [net, setNet] = useState<{ block: number; gas: string } | null>(null);
  const [offline, setOffline] = useState(false);
  const [activity] = useStored<Activity>("activity", NO_ACTIVITY);
  const { address } = useWallet();
  const [launches] = useStored<LaunchRecord[]>("launches", NO_LAUNCHES);

  useEffect(() => {
    const client = publicClient();
    const load = () => Promise.all([client.getBlockNumber(), client.getGasPrice()])
      .then(([b, g]) => { setNet({ block: Number(b), gas: Number(formatGwei(g)).toFixed(3) }); setOffline(false); })
      .catch(() => setOffline(true));
    load();
    const timer = setInterval(load, 8000);
    return () => clearInterval(timer);
  }, []);

  const xp = missions(activity).filter((m) => m.done).reduce((s, m) => s + m.xp, 0);
  const skeleton = <span className="skeleton inline-block h-7 w-28" />;
  const stats = [
    { icon: Box, label: offline ? "Latest block (network unreachable)" : "Latest block (live)", value: net ? <span key={net.block} className="animate-[pulse_.8s_ease_1]">{net.block.toLocaleString("en-US")}</span> : skeleton },
    { icon: Fuel, label: "Network fee level (gwei)", value: net?.gas ?? skeleton },
    { icon: Rocket, label: "Your launches", value: address || launches.length ? <Counter to={launches.length} /> : <span className="text-mute" aria-label="Connect a wallet">-</span> },
    { icon: Trophy, label: "Mission XP", value: <Counter to={xp} /> },
  ];

  return (
    <>
      <PageHeader icon={MODULES[0].icon} title="Dashboard" text="Network status and shortcuts to every feature." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map(({ icon: Icon, label, value }, i) => <Reveal key={i} delay={i * 0.07}><Panel className="h-full"><Icon className="size-5 text-neon" /><div className="mt-3 font-display text-2xl font-bold">{value}</div><div className="text-xs text-mute">{label}</div></Panel></Reveal>)}
      </div>
      <LaunchList />
      <h2 className="mt-12 mb-6 text-lg font-bold">Features</h2>
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        {MODULES.slice(1).map(({ href, label, icon: Icon, text }, i) => (
          <motion.li key={href} initial={{ opacity: 0, scale: 0.6, rotate: -8 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} transition={{ delay: 0.15 + i * 0.05, type: "spring", stiffness: 220, damping: 18 }}>
            <Link href={href} className="group block h-full" aria-label={`${label}: ${text}`}>
              <Panel className="flex h-full flex-col items-center gap-3 !py-6 text-center transition-transform duration-300 group-hover:-translate-y-2">
                <span className="relative grid size-16 place-items-center"><span className="hex absolute inset-0 bg-line transition-all duration-500 group-hover:rotate-180 group-hover:bg-neon" /><Icon className="relative size-6 text-neon transition-colors group-hover:text-ink" /></span>
                <h3 className="font-bold">{label}</h3>
                <p className="text-xs text-mute">{text}</p>
              </Panel>
            </Link>
          </motion.li>
        ))}
      </ul>
    </>
  );
}

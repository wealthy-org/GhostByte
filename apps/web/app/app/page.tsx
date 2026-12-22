"use client";
import { ArrowRight, Box, Fuel, Trophy, Rocket } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { formatGwei } from "viem";
import { MODULES } from "@/components/modules";
import { NO_ACTIVITY, NO_LAUNCHES, missions, useStored, type Activity, type LaunchRecord } from "@/components/storage";
import { Counter, PageHeader, Panel, Reveal } from "@ghostbyte/ui/ui";
import { publicClient } from "@ghostbyte/shared/chain";

export default function Dashboard() {
  const [net, setNet] = useState<{ block: number; gas: string } | null>(null);
  const [offline, setOffline] = useState(false);
  const [activity] = useStored<Activity>("activity", NO_ACTIVITY);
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
    { icon: Box, label: offline ? "Latest block (RPC unreachable)" : "Latest block (live)", value: net ? <span key={net.block} className="animate-[pulse_.8s_ease_1]">{net.block.toLocaleString("en-US")}</span> : skeleton },
    { icon: Fuel, label: "Gas price (gwei)", value: net?.gas ?? skeleton },
    { icon: Rocket, label: "Your launches", value: <Counter to={launches.length} /> },
    { icon: Trophy, label: "Mission XP", value: <Counter to={xp} /> },
  ];

  return (
    <>
      <PageHeader icon={MODULES[0].icon} title="Dashboard" text="Live network status and quick access to every module." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map(({ icon: Icon, label, value }, i) => <Reveal key={i} delay={i * 0.07}><Panel className="h-full"><Icon className="size-5 text-neon" /><div className="mt-3 font-display text-2xl font-bold">{value}</div><div className="text-xs text-mute">{label}</div></Panel></Reveal>)}
      </div>
      <h2 className="mt-10 mb-4 text-lg font-bold">Modules</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {MODULES.slice(1).map(({ href, label, icon: Icon, text }, i) => (
          <Reveal key={href} delay={(i % 2) * 0.06}>
            <Link href={href} className="group block"><Panel className="flex items-center gap-4"><Icon className="size-6 shrink-0 text-neon transition-transform group-hover:scale-125" /><div className="min-w-0"><h3 className="font-bold">{label}</h3><p className="text-sm text-mute">{text}</p></div><ArrowRight className="ml-auto size-4 shrink-0 text-mute transition group-hover:translate-x-1.5 group-hover:text-neon" /></Panel></Link>
          </Reveal>
        ))}
      </div>
    </>
  );
}

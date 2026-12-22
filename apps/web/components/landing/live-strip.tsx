"use client";
import { AnimatePresence, motion } from "motion/react";
import { Box, Fuel, ListChecks, Network } from "lucide-react";
import { useEffect, useState } from "react";
import { formatGwei } from "viem";
import { publicClient } from "@ghostbyte/shared/chain";

export function LiveStrip() {
  const [net, setNet] = useState<{ block: string; gas: string } | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const client = publicClient();
    const load = () => Promise.all([client.getBlockNumber(), client.getGasPrice()])
      .then(([b, g]) => { setNet({ block: b.toLocaleString("en-US"), gas: `${Number(formatGwei(g)).toFixed(3)} gwei` }); setFailed(false); })
      .catch(() => setFailed(true));
    load();
    const timer = setInterval(load, 6000);
    return () => clearInterval(timer);
  }, []);
  const pending = failed ? "Unavailable" : "Loading";
  const items = [
    { icon: Box, label: "Latest block", value: net?.block ?? pending },
    { icon: Fuel, label: "Gas price", value: net?.gas ?? pending },
    { icon: Network, label: "Testnet chain ID", value: "46630" },
    { icon: ListChecks, label: "Open risk rules", value: "13" },
  ];
  return (
    <div className="border-y border-line bg-panel/60">
      <dl className="mx-auto grid max-w-6xl grid-cols-2 gap-px px-5 md:grid-cols-4">
        {items.map(({ icon: Icon, label, value }, i) => (
          <motion.div key={label} initial={{ opacity: 0, y: 14 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.1 }} className="flex items-center gap-3 py-5">
            <Icon className="size-6 shrink-0 text-neon" />
            <div className="min-w-0"><dt className="text-xs text-mute">{label}</dt><dd className="relative h-7 overflow-hidden font-display text-lg font-bold"><AnimatePresence mode="popLayout" initial={false}><motion.span key={value} className="block" initial={{ y: 24, color: "#03fadb" }} animate={{ y: 0, color: "#e6f7f6" }} exit={{ y: -24, opacity: 0 }}>{value}</motion.span></AnimatePresence></dd></div>
          </motion.div>
        ))}
      </dl>
    </div>
  );
}

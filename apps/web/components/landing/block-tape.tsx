"use client";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { formatGwei } from "viem";
import { publicClient } from "@ghostbyte/shared/chain";

/** Live chain pulse: every poll that sees a new block pushes it onto the tape. */
export function BlockTape() {
  const [blocks, setBlocks] = useState<bigint[]>([]);
  const [gas, setGas] = useState("");
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const client = publicClient();
    const load = () => Promise.all([client.getBlockNumber({ cacheTime: 0 }), client.getGasPrice()])
      .then(([b, g]) => { setBlocks((list) => (list[0] === b ? list : [b, ...list].slice(0, 7))); setGas(Number(formatGwei(g)).toFixed(3)); setFailed(false); })
      .catch(() => setFailed(true));
    load();
    const timer = setInterval(load, 3000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="relative border-y border-line bg-ink/80">
      <div className="mx-auto flex max-w-7xl items-center gap-4 overflow-hidden px-5 py-3">
        <p className="shrink-0 font-mono text-xs text-mute"><span className={`mr-2 inline-block size-2 rounded-full ${failed ? "bg-rose-400" : "animate-pulse bg-neon"}`} />{failed ? "Network unreachable" : "Live blocks"}<span className="block pl-4 text-[11px]">{gas ? `${gas} gwei` : "Connecting"}</span></p>
        <ol aria-label="Latest blocks seen" className="flex min-w-0 flex-1 items-center gap-2 overflow-hidden">
          <AnimatePresence initial={false} mode="popLayout">
            {blocks.map((b, i) => (
              <motion.li layout key={b.toString()} initial={{ opacity: 0, x: -60, rotateX: 90 }} animate={{ opacity: 1 - i * 0.13, x: 0, rotateX: 0 }} exit={{ opacity: 0 }} transition={{ type: "spring", stiffness: 260, damping: 24 }} className={`cut-sm shrink-0 px-3 py-2 font-mono text-xs ${i === 0 ? "bg-neon font-bold text-ink" : "bg-line"}`}>
                {b.toLocaleString("en-US")}
              </motion.li>
            ))}
          </AnimatePresence>
        </ol>
        <p className="hidden shrink-0 font-mono text-xs text-mute sm:block">Chain 46630</p>
      </div>
    </div>
  );
}

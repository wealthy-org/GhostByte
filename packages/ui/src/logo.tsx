"use client";
import { motion } from "motion/react";

/** Vector trace of the GHOSTBYTE mark, using the coordinates and colours of the supplied artwork. */
const OUTER = "M627 74L1100 355V897L627 1180L154 897V355Z";
const INNER = "M627 103L1076 371V882L627 1150L179 882V371Z";
const G = "M489 326H739L861 451H544L472 521V729L531 787H783V707H627V592H915V782L783 917H475L340 784V469Z";

export function Logo({ size = 36, animate = false, className = "" }: { size?: number; animate?: boolean; className?: string }) {
  return (
    <svg viewBox="140 60 974 1134" width={size} height={(size * 1134) / 974} role="img" aria-label="GHOSTBYTE logo" className={className}>
      <motion.path d={OUTER} fill="#03fadb" initial={animate ? { opacity: 0, scale: 0.7, rotate: -30 } : false} animate={{ opacity: 1, scale: 1, rotate: 0 }} transition={{ duration: 0.8 }} />
      <path d={INNER} fill="#000b0f" />
      <motion.path d={G} fill="#03fadb" stroke="#03fadb" strokeWidth={6}
        initial={animate ? { pathLength: 0, fillOpacity: 0 } : false} animate={{ pathLength: 1, fillOpacity: 1 }}
        transition={{ pathLength: { duration: 1.4, delay: 0.4 }, fillOpacity: { duration: 0.5, delay: 1.6 } }} />
    </svg>
  );
}

export const Wordmark = ({ size = 30 }: { size?: number }) => (
  <span className="flex items-center gap-2.5 font-display text-lg font-bold tracking-[0.14em]"><Logo size={size} />GHOST<span className="-ml-2.5 text-neon">BYTE</span></span>
);

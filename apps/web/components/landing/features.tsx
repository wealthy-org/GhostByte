"use client";
import { motion, useScroll, useTransform } from "motion/react";
import { ArrowRight, Check } from "lucide-react";
import { useRef } from "react";
import { Button, Panel, Reveal } from "@ghostbyte/ui/ui";
import { MODULES } from "@/components/modules";
import { AlertsVisual, LaunchVisual, RadarVisual, ScannerVisual, ShieldVisual, SimulatorVisual } from "./visuals";

const FEATURES = [
  { href: "/app/launch", title: "Launch a token you can explain", text: "Describe your idea, edit the draft, simulate the gas and sign from your own wallet.", points: ["Fixed supply with no hidden mint", "No transfer tax and no owner", "Full review before you sign"], Visual: LaunchVisual },
  { href: "/app/scanner", title: "Read what a contract really does", text: "Paste an address and get a 0 to 100 risk score pinned to one block, with evidence for every point.", points: ["Bytecode and storage checks", "Plain-language summary", "Downloadable JSON report"], Visual: ScannerVisual },
  { href: "/app/shield", title: "Spot sensitive permissions", text: "Shield lists each rule, what triggered it and where it can be wrong.", points: ["Mint, blacklist, fee and pause functions", "Proxy and upgrade patterns", "Missing data is never counted as a pass"], Visual: ShieldVisual },
  { href: "/app/simulator", title: "Plan supply before it exists", text: "Shape the allocation and watch how it unlocks over 48 months.", points: ["Cliff and vesting preview", "Live gas estimate", "No price or return predictions"], Visual: SimulatorVisual },
  { href: "/app/radar", title: "See what is new on testnet", text: "Browse the explorer token index and follow launches made through the GHOSTBYTE factory.", points: ["One tap from listing to scan", "Filter by name or address", "Visible update time"], Visual: RadarVisual },
  { href: "/app/alerts", title: "Keep watch after launch", text: "Add tokens to a watchlist and get an in-app alert when something important changes.", points: ["Owner, supply and code changes", "Pause state and risk score", "Runs while the page is open"], Visual: AlertsVisual },
];

function Row({ feature, index }: { feature: (typeof FEATURES)[number]; index: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [50, -50]);
  const flip = index % 2 === 1;
  const mod = MODULES.find((m) => m.href === feature.href)!;
  const { Visual } = feature;
  return (
    <div ref={ref} className="grid items-center gap-10 md:grid-cols-2 md:gap-16">
      <motion.div className={flip ? "md:order-2" : ""} initial={{ opacity: 0, x: flip ? 40 : -40 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true, margin: "-80px" }} transition={{ duration: 0.6 }}>
        <p className="flex items-center gap-3"><span className="hex grid size-11 place-items-center bg-neon text-ink"><mod.icon className="size-5" /></span><span className="font-display text-neon">{mod.label}</span></p>
        <h3 className="mt-4 text-2xl font-bold sm:text-3xl">{feature.title}</h3>
        <p className="mt-3 text-mute">{feature.text}</p>
        <ul className="my-5 space-y-2">{feature.points.map((p) => <li key={p} className="flex items-center gap-3 text-sm"><Check className="size-4 shrink-0 text-neon" />{p}</li>)}</ul>
        <Button href={feature.href} variant="ghost">Open {mod.label}<ArrowRight className="size-4" /></Button>
      </motion.div>
      <motion.div style={{ y }} aria-hidden className={flip ? "md:order-1" : ""}>
        <Panel className="min-h-80 content-center p-6">{<Visual />}<p className="mt-4 text-center text-[11px] text-mute/70">Illustration</p></Panel>
      </motion.div>
    </div>
  );
}

export function Features() {
  return (
    <section className="mx-auto max-w-6xl px-5 py-24">
      <Reveal className="mx-auto mb-20 max-w-2xl text-center"><h2 className="text-3xl font-bold sm:text-4xl">Everything from first idea to daily monitoring</h2><p className="mt-3 text-mute">Six core tools that share the same rule: show the evidence and let you decide.</p></Reveal>
      <div className="space-y-28">{FEATURES.map((f, i) => <Row key={f.href} feature={f} index={i} />)}</div>
    </section>
  );
}

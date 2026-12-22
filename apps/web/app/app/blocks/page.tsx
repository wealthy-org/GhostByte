"use client";
import { motion } from "motion/react";
import { Blocks, Coins, Landmark, Layers, Timer, Vote } from "lucide-react";
import { Button, PageHeader, Panel, Reveal } from "@ghostbyte/ui/ui";

const MODULES = [
  { name: "Fixed supply", icon: Coins, ready: true, text: "ERC-20 minted once. No owner or extra mint." },
  { name: "Vesting", icon: Timer, ready: false, text: "Cliff and linear release schedules." },
  { name: "Treasury", icon: Landmark, ready: false, text: "Controlled custody with transparent rules." },
  { name: "Governance", icon: Vote, ready: false, text: "Proposals and token-weighted voting." },
  { name: "Staking", icon: Layers, ready: false, text: "Lock tokens under a defined reward policy." },
];

export default function BlocksPage() {
  return (
    <>
      <PageHeader icon={Blocks} title="Ghost Blocks" text="Each module needs a specification, audit and compatibility tests before release. Arbitrary contract composition is not offered." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{MODULES.map((m, i) => (
        <Reveal key={m.name} delay={i * 0.08}>
          <motion.div whileHover={{ y: -6 }} className="h-full">
            <Panel className="h-full">
              <m.icon className={`size-8 ${m.ready ? "text-neon" : "text-mute"}`} /><h3 className="mt-3 text-lg font-bold">{m.name}</h3><p className="mt-1 mb-4 text-sm text-mute">{m.text}</p>
              {m.ready ? <Button href="/app/launch">Use in Launch</Button> : <span className="inline-block border border-line px-3 py-1.5 text-xs text-mute">Planned</span>}
            </Panel>
          </motion.div>
        </Reveal>
      ))}</div>
    </>
  );
}

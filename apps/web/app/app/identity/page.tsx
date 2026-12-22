"use client";
import { motion } from "motion/react";
import { Award, BookOpen, Fingerprint, Rocket, ScanSearch, ShieldCheck, Wallet } from "lucide-react";
import { NO_ACTIVITY, NO_LAUNCHES, useStored, write, type Activity, type LaunchRecord } from "@/components/storage";
import { AccountBar } from "@/components/account-bar";
import { useProgress } from "@/components/session";
import { Button, Empty, PageHeader, Panel, api } from "@ghostbyte/ui/ui";
import { useWallet } from "@/components/wallet";

export default function Identity() {
  const { address, open } = useWallet();
  const progress = useProgress();
  const a = progress.activity;
  const remove = async () => {
    if (!confirm("Delete your server account data and Telegram watchlist?")) return;
    await api("/api/progress/delete", {});
    await progress.refresh();
  };
  const [launches] = useStored<LaunchRecord[]>("launches", NO_LAUNCHES);
  const mine = launches.filter((l) => l.wallet === address);
  const badges = [
    { name: "Scout", rule: "Run 1 scan", icon: ScanSearch, on: !!a.scan },
    { name: "Guardian", rule: "Review 3 Shield reports", icon: ShieldCheck, on: (a.shield ?? 0) >= 3 },
    { name: "Scholar", rule: "Pass every lesson", icon: BookOpen, on: (a.lessons?.length ?? 0) >= 4 },
    { name: "Builder", rule: "Launch 1 testnet token", icon: Rocket, on: !!a.launch },
  ];
  return (
    <>
      <PageHeader icon={Fingerprint} title="Ghost ID" text="Optional profile. It is not a verified identity and ignores balances. A wallet signature proves control of an address, not who you are." />
      <Panel className="mb-4">
        {address ? (
          <div className="flex flex-wrap items-center gap-4">
            <motion.div animate={{ rotate: [0, 6, -6, 0] }} transition={{ repeat: Infinity, duration: 7 }} className="hex size-20" style={{ background: `conic-gradient(#${address.slice(2, 8)}, #03fadb, #${address.slice(-6)}, #${address.slice(2, 8)})` }} />
            <div className="min-w-0"><p className="font-mono text-sm break-all">{address}</p><p className="text-sm text-mute">{mine.length} launch(es) recorded on this device</p></div>
          </div>
        ) : <Empty icon={Wallet} title="No wallet connected"><p className="mb-3">Connect to view your profile.</p><Button onClick={open}>Connect wallet</Button></Empty>}
      </Panel>
      <AccountBar progress={progress} />
      <div className="grid gap-3 sm:grid-cols-4">{badges.map(({ name, rule, icon: Icon, on }) => <motion.div key={name} whileHover={{ y: -6 }}><Panel className="h-full text-center"><div className={on ? "" : "opacity-50"}><span className={`hex mx-auto grid size-16 place-items-center ${on ? "bg-neon text-ink" : "bg-line text-mute"}`}><Icon className="size-7" /></span><h3 className="mt-3 font-bold">{name}</h3><p className="text-xs text-mute">{rule}</p></div></Panel></motion.div>)}</div>
      <p className="mt-6 flex flex-wrap items-center gap-2 text-xs text-mute"><Award className="size-4" />{progress.verified ? <>Badges come from your server account.<button className="underline" onClick={remove}>Delete server data</button></> : <>Badges come from actions recorded locally.</>}<button className="underline" onClick={() => { if (confirm("Reset local activity and badges?")) write<Activity>("activity", NO_ACTIVITY, () => ({})); }}>Reset local</button></p>
    </>
  );
}

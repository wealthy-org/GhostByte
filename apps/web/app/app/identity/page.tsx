"use client";
import { motion } from "motion/react";
import { Award, BadgeCheck, BookOpen, Fingerprint, PenLine, Rocket, ScanSearch, ShieldCheck, Wallet } from "lucide-react";
import { NO_ACTIVITY, NO_LAUNCHES, useStored, write, type Activity, type LaunchRecord } from "@/components/storage";
import { Button, Empty, PageHeader, Panel, api } from "@ghostbyte/ui/ui";
import { errorText, useWallet } from "@/components/wallet";
import { useToast } from "@/components/toast";
import { useState } from "react";

/** Optional signature challenge handled by the API. No transaction is sent. */
function SignIn() {
  const { address, clients } = useWallet();
  const toast = useToast();
  const [verified, setVerified] = useState("");
  const [busy, setBusy] = useState(false);
  const signIn = async () => {
    const wallet = clients()?.wallet;
    if (!wallet || !address) return;
    setBusy(true);
    try {
      const { message } = await api<{ message: string }>("/api/auth/challenge", { address });
      const signature = await wallet.signMessage({ account: address, message });
      await api("/api/auth/verify", { address, signature });
      setVerified(address); toast("Wallet ownership verified.", "success");
    } catch (e) { toast(errorText(e), "error"); }
    setBusy(false);
  };
  return verified === address
    ? <motion.p initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="ml-auto flex items-center gap-2 text-sm text-neon"><BadgeCheck className="size-5" />Ownership verified</motion.p>
    : <Button className="ml-auto" loading={busy} onClick={signIn}><PenLine className="size-4" />Verify with signature</Button>;
}

export default function Identity() {
  const { address, open } = useWallet();
  const [a] = useStored<Activity>("activity", NO_ACTIVITY);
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
      <PageHeader icon={Fingerprint} title="Ghost ID" text="Optional profile. It is not a verified identity, ignores balances, and its activity stays in this browser." />
      <Panel className="mb-4">
        {address ? (
          <div className="flex flex-wrap items-center gap-4">
            <motion.div animate={{ rotate: [0, 6, -6, 0] }} transition={{ repeat: Infinity, duration: 7 }} className="hex size-20" style={{ background: `conic-gradient(#${address.slice(2, 8)}, #03fadb, #${address.slice(-6)}, #${address.slice(2, 8)})` }} />
            <div className="min-w-0"><p className="font-mono text-sm break-all">{address}</p><p className="text-sm text-mute">{mine.length} launch(es) recorded on this device</p></div>
            <SignIn />
          </div>
        ) : <Empty icon={Wallet} title="No wallet connected"><p className="mb-3">Connect to view your profile.</p><Button onClick={open}>Connect wallet</Button></Empty>}
      </Panel>
      <div className="grid gap-3 sm:grid-cols-4">{badges.map(({ name, rule, icon: Icon, on }) => <motion.div key={name} whileHover={{ y: -6 }}><Panel className="h-full text-center"><div className={on ? "" : "opacity-50"}><span className={`hex mx-auto grid size-16 place-items-center ${on ? "bg-neon text-ink" : "bg-line text-mute"}`}><Icon className="size-7" /></span><h3 className="mt-3 font-bold">{name}</h3><p className="text-xs text-mute">{rule}</p></div></Panel></motion.div>)}</div>
      <p className="mt-6 flex flex-wrap items-center gap-2 text-xs text-mute"><Award className="size-4" />Badges come from actions recorded locally.<button className="underline" onClick={() => { if (confirm("Reset local activity and badges?")) write<Activity>("activity", NO_ACTIVITY, () => ({})); }}>Reset</button></p>
    </>
  );
}

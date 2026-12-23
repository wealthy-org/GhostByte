"use client";
import { Blocks } from "lucide-react";
import { useState } from "react";
import { Communities } from "@/components/community";
import { VestingPanel } from "@/components/vesting";
import { Button, PageHeader } from "@ghostbyte/ui/ui";

export default function BlocksPage() {
  const [tab, setTab] = useState<"vesting" | "community">("vesting");
  return (
    <>
      <PageHeader icon={Blocks} title="Ghost Blocks" text="Vesting, staking, treasury and governance for testnet tokens. Experimental: these contracts are tested but not audited. Do not put anything of value in them." />
      <div className="mb-4 flex flex-wrap gap-3">
        <Button variant={tab === "vesting" ? "solid" : "ghost"} onClick={() => setTab("vesting")}>Vesting</Button>
        <Button variant={tab === "community" ? "solid" : "ghost"} onClick={() => setTab("community")}>Staking and governance</Button>
        <Button variant="ghost" href="/app/launch">Fixed supply token</Button>
      </div>
      {tab === "vesting" ? <VestingPanel /> : <Communities />}
    </>
  );
}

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
      <PageHeader icon={Blocks} title="Ghost Blocks" text="Lock tokens, stake them and vote with a community. This is experimental and has not had a professional audit, so do not put anything valuable in it." />
      <div className="mb-4 flex flex-wrap gap-3">
        <Button variant={tab === "vesting" ? "solid" : "ghost"} onClick={() => setTab("vesting")}>Lock tokens</Button>
        <Button variant={tab === "community" ? "solid" : "ghost"} onClick={() => setTab("community")}>Staking and voting</Button>
        <Button variant="ghost" href="/app/launch">Create a token</Button>
      </div>
      {tab === "vesting" ? <VestingPanel /> : <Communities />}
    </>
  );
}

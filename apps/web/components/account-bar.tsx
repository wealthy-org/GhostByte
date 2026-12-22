"use client";
import { BadgeCheck, PenLine } from "lucide-react";
import { Button, Panel } from "@ghostbyte/ui/ui";
import type { useProgress } from "./session";
import { useWallet } from "./wallet";

/** Says where the shown progress comes from, and offers sign-in. */
export function AccountBar({ progress }: { progress: ReturnType<typeof useProgress> }) {
  const { address, open } = useWallet();
  const { session, signIn, signOut, busy, verified, error } = progress;
  return (
    <Panel className="mb-4 flex flex-wrap items-center justify-between gap-3 text-sm">
      <span className="flex items-center gap-2 text-mute">
        {verified && <BadgeCheck className="size-5 shrink-0 text-neon" />}
        {error || (verified ? "Server account: progress is recorded from actions the server checked, while you are signed in." : "Progress in this browser only. Sign in to build a server account.")}
      </span>
      {session ? <button className="underline" onClick={signOut}>Sign out</button>
        : <Button variant="ghost" loading={busy} onClick={address ? signIn : open}><PenLine className="size-4" />{address ? "Sign in" : "Connect wallet"}</Button>}
    </Panel>
  );
}

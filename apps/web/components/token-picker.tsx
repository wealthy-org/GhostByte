"use client";
import { useEffect, useState } from "react";
import { api } from "@ghostbyte/ui/ui";
import { short } from "@ghostbyte/shared/chain";
import type { Launch } from "@ghostbyte/shared/types";
import { NO_LAUNCHES, useStored, type LaunchRecord } from "./storage";
import { useWallet } from "./wallet";

/** A shortcut for the wallet's own launches, so nobody has to retype an address. */
export function TokenPicker({ onPick }: { onPick: (address: string) => void }) {
  const [saved] = useStored<LaunchRecord[]>("launches", NO_LAUNCHES);
  const { address } = useWallet();
  const [found, setFound] = useState<Launch[]>([]);
  useEffect(() => {
    api<{ launches: Launch[] }>("/api/launches").then((d) => setFound(d.launches)).catch(() => {});
  }, []);

  const mine = new Map<string, { token: string; symbol: string }>();
  for (const l of saved) mine.set(l.token.toLowerCase(), l);
  for (const l of found) if (address && l.creator.toLowerCase() === address.toLowerCase()) mine.set(l.token.toLowerCase(), l);
  if (!mine.size) return null;
  return (
    <select aria-label="Your launches" className="field !w-auto" value="" onChange={(e) => e.target.value && onPick(e.target.value)}>
      <option value="">Pick from your launches</option>
      {[...mine.values()].map((t) => <option key={t.token} value={t.token}>{t.symbol} ({short(t.token)})</option>)}
    </select>
  );
}

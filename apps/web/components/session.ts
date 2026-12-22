"use client";
import { useCallback, useEffect, useState } from "react";
import { api } from "@ghostbyte/ui/ui";
import { NO_ACTIVITY, useStored, type Activity } from "./storage";
import { useToast } from "./toast";
import { errorText, useWallet } from "./wallet";

type Session = { address: string; token: string; expires: number };
const read = (): Session | null => {
  try { const s = JSON.parse(sessionStorage.getItem("gb:session") ?? "null") as Session | null; return s && s.expires > Date.now() ? s : null; }
  catch { return null; }
};

/** Signature sign-in for server accounts. Lasts one hour and stays in this tab. */
export function useSession() {
  const { address, clients } = useWallet();
  const toast = useToast();
  const [session, setSession] = useState<Session | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const saved = read();
    // A session never carries over to a different account.
    if (saved && address && saved.address.toLowerCase() !== address.toLowerCase()) { sessionStorage.removeItem("gb:session"); setSession(null); }
    else setSession(saved);
  }, [address]);

  const signIn = useCallback(async () => {
    const wallet = clients()?.wallet;
    if (!wallet || !address) return;
    setBusy(true);
    try {
      const { message } = await api<{ message: string }>("/api/auth/challenge", { address });
      const signature = await wallet.signMessage({ account: address, message });
      const next = { address, ...(await api<{ token: string; expires: number }>("/api/auth/verify", { address, signature })) };
      sessionStorage.setItem("gb:session", JSON.stringify(next));
      setSession(next);
      toast("Signed in.", "success");
    } catch (e) { toast(errorText(e), "error"); }
    setBusy(false);
  }, [address, clients, toast]);

  const signOut = () => { sessionStorage.removeItem("gb:session"); setSession(null); };
  return { session, signIn, signOut, busy };
}

/** Server progress when signed in, otherwise what this browser recorded. */
export function useProgress() {
  const [local] = useStored<Activity>("activity", NO_ACTIVITY);
  const auth = useSession();
  const [server, setServer] = useState<Activity | null>(null);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    if (!auth.session) return setServer(null);
    try {
      setError("");
      await api<Activity>("/api/progress");
      setServer(await api<Activity>("/api/progress/launches", {}));
    } catch (e) { setError((e as Error).message); }
  }, [auth.session]);
  useEffect(() => { refresh(); }, [refresh]);

  return { ...auth, activity: server ?? local, verified: server !== null, error, refresh };
}

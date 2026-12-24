"use client";
import { WalletCoinbase, WalletMetamask, WalletRabby } from "@web3icons/react";
import { AnimatePresence, motion } from "motion/react";
import { ExternalLink, LogOut, Wallet, X } from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { createPublicClient, createWalletClient, custom, getAddress, type Address, type EIP1193Provider } from "viem";
import { robinhoodTestnet, short } from "@ghostbyte/shared/chain";
import { track } from "./storage";
import { useToast } from "./toast";

type Detail = { info: { uuid: string; name: string; icon: string }; provider: EIP1193Provider };
type State = {
  address: Address | null; chainId: number | null; wrongChain: boolean;
  open: () => void; disconnect: () => void; switchChain: () => Promise<void>;
  clients: () => { wallet: ReturnType<typeof createWalletClient>; reader: ReturnType<typeof createPublicClient> } | null;
};

const Context = createContext<State | null>(null);
export const useWallet = () => useContext(Context)!;
export const errorText = (e: unknown) => {
  const err = e as { code?: number; shortMessage?: string; message?: string };
  if (err?.code === 4001 || /rejected|denied/i.test(err?.shortMessage ?? err?.message ?? "")) return "Request rejected in your wallet.";
  const text = `${err?.shortMessage ?? ""} ${err?.message ?? ""}`;
  if (/less than block base fee|fee cap|underpriced/i.test(text)) return "The network fee changed while sending. Please try again.";
  if (/insufficient funds/i.test(text)) return "Not enough testnet ETH to pay the network fee. Get free testnet ETH (link in the menu), then try again.";
  if (/revert/i.test(text)) return "The network rejected this action. Check the amounts and whether it is allowed right now.";
  if (/timed out|timeout/i.test(text)) return "The network is slow to answer. Your transaction may still go through, so check your wallet before trying again.";
  if (/fetch|network|HTTP request/i.test(text)) return "Could not reach the network. Check your connection and try again.";
  // Our own messages are plain sentences. Library errors are not, so they are replaced.
  return err?.shortMessage === undefined && err?.code === undefined && err?.message ? err.message : "Something went wrong. Try again.";
};

export function WalletProvider({ children }: { children: React.ReactNode }) {
  const toast = useToast();
  const [wallets, setWallets] = useState<Detail[]>([]);
  const [active, setActive] = useState<EIP1193Provider | null>(null);
  const [address, setAddress] = useState<Address | null>(null);
  const [chainId, setChainId] = useState<number | null>(null);
  const [modal, setModal] = useState(false);

  useEffect(() => {
    const onAnnounce = (e: Event) => {
      const detail = (e as CustomEvent<Detail>).detail;
      setWallets((list) => (list.some((w) => w.info.uuid === detail.info.uuid) ? list : [...list, detail]));
    };
    window.addEventListener("eip6963:announceProvider", onAnnounce);
    window.dispatchEvent(new Event("eip6963:requestProvider"));
    return () => window.removeEventListener("eip6963:announceProvider", onAnnounce);
  }, []);

  useEffect(() => {
    if (!active) return;
    const accounts = (list: Address[]) => setAddress(list[0] ? getAddress(list[0]) : null);
    const chain = (id: string) => setChainId(Number(id));
    active.on?.("accountsChanged", accounts);
    active.on?.("chainChanged", chain);
    return () => { active.removeListener?.("accountsChanged", accounts); active.removeListener?.("chainChanged", chain); };
  }, [active]);

  const connect = async (provider: EIP1193Provider) => {
    try {
      const [account] = (await provider.request({ method: "eth_requestAccounts" })) as Address[];
      setActive(provider);
      setAddress(getAddress(account));
      setChainId(Number(await provider.request({ method: "eth_chainId" })));
      setModal(false);
      track("wallet");
      toast("Wallet connected.", "success");
    } catch (e) { toast(errorText(e), "error"); }
  };

  const switchChain = useCallback(async () => {
    if (!active) return;
    const hex = `0x${robinhoodTestnet.id.toString(16)}`;
    try {
      await active.request({ method: "wallet_switchEthereumChain", params: [{ chainId: hex }] });
    } catch (e) {
      if ((e as { code?: number }).code !== 4902) return toast(errorText(e), "error");
      try {
        await active.request({ method: "wallet_addEthereumChain", params: [{ chainId: hex, chainName: robinhoodTestnet.name, nativeCurrency: robinhoodTestnet.nativeCurrency, rpcUrls: [...robinhoodTestnet.rpcUrls.default.http], blockExplorerUrls: [robinhoodTestnet.blockExplorers.default.url] }] });
      } catch (inner) { toast(errorText(inner), "error"); }
    }
    setChainId(Number(await active.request({ method: "eth_chainId" })));
  }, [active, toast]);

  const value: State = {
    address, chainId, wrongChain: address !== null && chainId !== robinhoodTestnet.id,
    open: () => setModal(true),
    disconnect: () => { setActive(null); setAddress(null); setChainId(null); },
    switchChain,
    clients: () => active && address ? {
      wallet: createWalletClient({ account: address, chain: robinhoodTestnet, transport: custom(active) }),
      reader: createPublicClient({ chain: robinhoodTestnet, transport: custom(active) }),
    } : null,
  };

  const installs = [["MetaMask", "https://metamask.io/download/", WalletMetamask], ["Rabby", "https://rabby.io/", WalletRabby], ["Coinbase Wallet", "https://www.coinbase.com/wallet/downloads", WalletCoinbase]] as const;

  return (
    <Context.Provider value={value}>
      {children}
      <AnimatePresence>
        {modal && (
          <motion.div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setModal(false)} onKeyDown={(e) => e.key === "Escape" && setModal(false)}>
            <motion.div role="dialog" aria-modal="true" aria-label="Connect wallet" className="panel cut w-full max-w-sm p-6" initial={{ scale: 0.92, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 10 }} onClick={(e) => e.stopPropagation()}>
              <div className="mb-1 flex items-center justify-between"><h2 className="text-xl font-bold">Connect wallet</h2><button autoFocus aria-label="Close" onClick={() => setModal(false)} className="p-1 text-mute hover:text-white"><X className="size-5" /></button></div>
              <p className="mb-5 text-sm text-mute">Your money stays in your wallet. GHOSTBYTE never asks for your private key or recovery words.</p>
              <div className="space-y-2">
                {wallets.map((w) => (
                  <button key={w.info.uuid} onClick={() => connect(w.provider)} className="flex w-full items-center gap-3 border border-line p-3 text-left transition hover:translate-x-1 hover:border-neon">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={w.info.icon} alt="" className="size-8" />{w.info.name}
                  </button>
                ))}
                {!wallets.length && (window as { ethereum?: EIP1193Provider }).ethereum && (
                  <button onClick={() => connect((window as unknown as { ethereum: EIP1193Provider }).ethereum)} className="flex w-full items-center gap-3 border border-line p-3 hover:border-neon"><Wallet className="size-6 text-neon" />Browser wallet</button>
                )}
                {!wallets.length && (
                  <>
                    <p className="pt-2 text-xs text-mute">No wallet detected here. Install one, or open this page in a new tab if it is already installed.</p>
                    {installs.map(([name, href, Icon]) => (
                      <a key={name} href={href} target="_blank" rel="noreferrer" className="flex items-center gap-3 border border-line p-3 transition hover:translate-x-1 hover:border-neon"><Icon variant="branded" size={28} />{name}<ExternalLink className="ml-auto size-4 text-mute" /></a>
                    ))}
                  </>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </Context.Provider>
  );
}

export function WalletButton() {
  const { address, wrongChain, open, disconnect, switchChain } = useWallet();
  if (!address) return <button onClick={open} className="cut-sm flex items-center gap-2 bg-neon px-4 py-2 text-sm font-semibold text-ink transition hover:brightness-110 active:scale-95"><Wallet className="size-4" />Connect</button>;
  if (wrongChain) return <button onClick={switchChain} className="cut-sm bg-amber-300 px-4 py-2 text-sm font-semibold text-ink">Switch network</button>;
  return (
    <button onClick={disconnect} title="Disconnect" className="group flex items-center gap-2 border border-line px-3 py-2 font-mono text-xs hover:border-neon">
      <span className="hex size-3 bg-neon" />{short(address)}<LogOut className="size-3.5 text-mute group-hover:text-neon" />
    </button>
  );
}

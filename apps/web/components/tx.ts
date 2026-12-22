"use client";
import { useState } from "react";
import { erc20Abi, getAddress, isAddress, type Abi, type Address, type PublicClient } from "viem";
import { publicClient } from "@ghostbyte/shared/chain";
import { useToast } from "./toast";
import { errorText, useWallet } from "./wallet";

export const reader = () => publicClient() as PublicClient;

export async function tokenInfo(address: string) {
  if (!isAddress(address, { strict: false })) throw new Error("Enter a valid token address.");
  const token = getAddress(address);
  const read = <T,>(functionName: "symbol" | "decimals") => reader().readContract({ address: token, abi: erc20Abi, functionName }) as Promise<T>;
  const [symbol, decimals] = await Promise.all([read<string>("symbol").catch(() => "TOKEN"), read<number>("decimals")]).catch(() => { throw new Error("This address is not an ERC-20 token."); });
  return { address: token, symbol: symbol.slice(0, 20), decimals };
}

type Call = { address: Address; abi: Abi; functionName: string; args?: readonly unknown[]; value?: bigint };

/** Simulates, asks the wallet to sign, and waits. `busy` holds the label of the running action. */
export function useTx() {
  const wallet = useWallet();
  const toast = useToast();
  const [busy, setBusy] = useState("");

  async function send(call: Call) {
    const clients = wallet.clients()!;
    const { request } = await clients.reader.simulateContract({ ...call, account: wallet.address! });
    const receipt = await clients.reader.waitForTransactionReceipt({ hash: await clients.wallet.writeContract(request), timeout: 120_000 });
    if (receipt.status !== "success") throw new Error("The transaction reverted on-chain.");
    return receipt;
  }

  /** Approves only when the current allowance is too small, and only for the needed amount. */
  async function approve(token: Address, spender: Address, amount: bigint) {
    const current = await reader().readContract({ address: token, abi: erc20Abi, functionName: "allowance", args: [wallet.address!, spender] });
    if (current < amount) await send({ address: token, abi: erc20Abi, functionName: "approve", args: [spender, amount] });
  }

  async function run(label: string, task: () => Promise<void>, done = "Confirmed on testnet.") {
    if (!wallet.address) return wallet.open();
    if (wallet.wrongChain) return wallet.switchChain();
    setBusy(label);
    try { await task(); toast(done, "success"); }
    catch (e) { toast(errorText(e), "error"); }
    setBusy("");
  }

  return { busy, send, approve, run, address: wallet.address };
}

import { isAddress, type PublicClient } from "viem";
import { publicClient, robinhoodTestnet } from "@/lib/chain";
import { collectFacts } from "@/lib/scan";
import { fail, limited, ok } from "@/lib/server";

export async function GET(request: Request, { params }: { params: Promise<{ chainId: string; address: string }> }) {
  const blocked = limited(request);
  if (blocked) return blocked;
  const { chainId, address } = await params;
  if (Number(chainId) !== robinhoodTestnet.id) return fail("Unsupported chain.");
  if (!isAddress(address, { strict: false })) return fail("Invalid address.");
  try {
    const client = publicClient() as PublicClient;
    const blockNumber = await client.getBlockNumber();
    const facts = await collectFacts(client, address, blockNumber);
    return facts ? ok({ address, blockNumber: blockNumber.toString(), ...facts.erc20, owner: facts.owner }) : fail("No contract at this address.", 404);
  } catch {
    return fail("RPC request failed.", 502);
  }
}

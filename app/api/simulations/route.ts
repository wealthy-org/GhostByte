import { encodeDeployData, formatEther } from "viem";
import { fixedSupplyToken } from "@/lib/artifacts";
import { publicClient } from "@/lib/chain";
import { fail, limited, ok } from "@/lib/server";
import { validateDraft, type TokenDraft } from "@/lib/token";

export async function POST(request: Request) {
  const blocked = limited(request);
  if (blocked) return blocked;
  const body = (await request.json().catch(() => null)) as Partial<TokenDraft> | null;
  const draft = { name: String(body?.name ?? ""), symbol: String(body?.symbol ?? ""), supply: String(body?.supply ?? ""), metadataURI: "" };
  if (Object.keys(validateDraft(draft)).length) return fail("The token configuration is not valid.");
  const sender = "0x000000000000000000000000000000000000dEaD";
  try {
    const client = publicClient();
    const data = encodeDeployData({ abi: fixedSupplyToken.abi, bytecode: fixedSupplyToken.bytecode, args: [draft.name, draft.symbol, BigInt(draft.supply) * 10n ** 18n, sender] });
    const [gas, gasPrice, block] = await Promise.all([client.estimateGas({ account: sender, data }), client.getGasPrice(), client.getBlockNumber()]);
    return ok({
      gas: gas.toString(), gasPriceWei: gasPrice.toString(), costEth: formatEther(gas * gasPrice), blockNumber: block.toString(), time: new Date().toISOString(),
      assumptions: ["Direct deployment of the fixed-supply token. A factory launch uses slightly different gas.", "Gas price is read at request time and can change.", "No transaction is sent."],
    });
  } catch {
    return fail("Gas estimation failed. The public RPC may be busy.", 502);
  }
}

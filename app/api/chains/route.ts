import { robinhoodTestnet as c } from "@/lib/chain";
import { ok } from "@/lib/server";

export const GET = () => ok([{ id: c.id, name: c.name, rpc: c.rpcUrls.default.http[0], explorer: c.blockExplorers.default.url, testnet: true }]);

# Runbooks

## RPC is failing

1. Call `eth_chainId` on the RPC and expect `0xb626`.
2. Public endpoints are rate limited. Move to a provider endpoint in `packages/shared/src/chain.ts`.
3. Scans of old blocks need an archive endpoint.

## Explorer is unavailable

Scans still work. Holder data and source status show as unavailable, and the Radar token index returns an error.

## Launch transaction stuck

Open the transaction link in the wizard, then use **Check transaction**. Do not submit a second deployment before the first one resolves.

## Radar shows no launches

1. Check `contracts/deployments/46630.json` or `NEXT_PUBLIC_FACTORY_ADDRESS`.
2. Restart the API.

## Alerts worker

```bash
WATCH_ADDRESSES=0x...,0x... pnpm alerts:worker
```

It logs changes to the console every two minutes.

## Incident response

1. Stop the affected app.
2. Keep logs and record block numbers.
3. Tell users what happened and what is still unknown.
4. Deployed contracts cannot be paused or changed.

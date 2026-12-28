# Getting started

GHOSTBYTE is a non-custodial launchpad and token intelligence toolkit for **Robinhood Chain mainnet** (chain ID 4663). This is a pre-launch, unaudited build that handles real ETH.

## Requirements

- Node.js 20.12 or newer
- pnpm 10
- An EVM wallet and ETH on Robinhood Chain. Move it there through the [bridge](https://docs.robinhood.com/chain/bridging); the gas token is ETH.

## Run locally

```bash
pnpm install
cp .env.example .env
pnpm dev
```

The web app runs on port 3000 and the API on port 4000. The browser only talks to the web app, which forwards `/api` requests to the API.

## Launch your first token

1. Open **Launch** and describe your token, or fill in the fields yourself.
2. Check the gas estimate and security review.
3. Connect your wallet and switch to Robinhood Chain. The site offers to add the network if your wallet does not know it.
4. Confirm the details, then sign.
5. Open the new token in **AI Scanner**.

## Contracts on Robinhood Chain mainnet

These are the GHOSTBYTE contracts on chain 4663. The site reads them from the `NEXT_PUBLIC_*` environment variables. The same addresses are recorded in `contracts/deployments/4663.json`.

| Contract | Address | What it does | Explorer |
|---|---|---|---|
| TokenFactory | `0xa0fe411c9a3abe9ab57b2fd28d4b27074021f5c6` | Creates tokens for Launch and Radar. Deployed in block 146384352. | [View](https://robinhoodchain.blockscout.com/address/0xa0fe411c9a3abe9ab57b2fd28d4b27074021f5c6) |
| LogoRegistry | `0x627612001e9ae52941330d741f7e395c46ec853b` | Stores token logos on-chain. | [View](https://robinhoodchain.blockscout.com/address/0x627612001e9ae52941330d741f7e395c46ec853b) |
| VestingVault | `0x414f5d31d25339e5fd42b9a175414273ac86c3f5` | Locks team tokens on a schedule. | [View](https://robinhoodchain.blockscout.com/address/0x414f5d31d25339e5fd42b9a175414273ac86c3f5) |
| CommunityFactory | `0xde64266ebb1bed60dd6c499560bc1c05cdfacac1` | Creates staking and voting communities. | [View](https://robinhoodchain.blockscout.com/address/0xde64266ebb1bed60dd6c499560bc1c05cdfacac1) |

Check the source status of each contract on its explorer page before you rely on it.

## Legacy testnet contracts (reference only)

GHOSTBYTE ran on the Robinhood Chain testnet (chain ID 46630) before the mainnet launch. The app no longer uses these addresses. They are listed here only so that earlier launches and transactions can be traced.

| Item | Address | Explorer |
|---|---|---|
| TokenFactory (testnet) | `0xC7682B41cD10355D54394934130C650417294E17` (deployed in block 167879335) | [View](https://explorer.testnet.chain.robinhood.com/address/0xc7682b41cd10355d54394934130c650417294e17?tab=contract) |
| VestingVault (testnet) | `0x8925caad31c3a1ef66e41b7988a1d2b43bb382e9` | [View](https://explorer.testnet.chain.robinhood.com/address/0x8925caad31c3a1ef66e41b7988a1d2b43bb382e9) |
| LogoRegistry (testnet) | `0x879749bc2d2659fcec40bdd68ac2a97013e0fbe7` | [View](https://explorer.testnet.chain.robinhood.com/address/0x879749bc2d2659fcec40bdd68ac2a97013e0fbe7) |
| CommunityFactory (testnet) | `0x1f5e66fd1842c687e6aae0302fda0051a1942f14` | [View](https://explorer.testnet.chain.robinhood.com/address/0x1f5e66fd1842c687e6aae0302fda0051a1942f14) |
| Launch transaction | `0x6a3850bf630b0a5c28e3c38f1eff9eed022c13a3b4bf46bf5b90160fe533f9cf` | [View](https://explorer.testnet.chain.robinhood.com/tx/0x6a3850bf630b0a5c28e3c38f1eff9eed022c13a3b4bf46bf5b90160fe533f9cf) |
| Example token | `0x155bc06240dE046112e86C63a35f8b954AF32Ea2` | [View](https://explorer.testnet.chain.robinhood.com/token/0x155bc06240dE046112e86C63a35f8b954AF32Ea2) |
| Example token | `0xd6375Ea920BA2609b4bEC14dBdeA57697e30EC32` | [View](https://explorer.testnet.chain.robinhood.com/token/0xd6375Ea920BA2609b4bEC14dBdeA57697e30EC32) |
| Contract (purpose not recorded in the repo) | `0xcb6a7ed6d0b09ef03ce541707e8c9a56be433678` | [View](https://explorer.testnet.chain.robinhood.com/address/0xcb6a7ed6d0b09ef03ce541707e8c9a56be433678?tab=contract) |

Do not send real funds to these addresses. Do not use them in new launches.

## Deploy the contracts

Deploying spends real ETH and the result cannot be undone. Use a dedicated deployer wallet that holds only the ETH it needs.

```bash
# Keep the key in a file outside the repository, for example C:\keys\deployer.key
CONFIRM_MAINNET=yes DEPLOYER_KEY_FILE=/path/outside/repo/deployer.key pnpm contracts:deploy-mainnet
```

The script checks the chain ID, compiles, deploys the four contracts, verifies each one on the explorer, and records the addresses. It stops at the first failure.

- It refuses to run without `CONFIRM_MAINNET=yes`.
- It refuses to run if addresses are already recorded. Use `--fresh` only when you intend to replace them. The live site keeps using the old addresses until its environment variables are changed.
- To verify and print the summary without sending any transaction, run `pnpm contracts:deploy-mainnet --verify-only`.
- Verification needs `EXPLORER_API_URL` and `EXPLORER_API_KEY` in `.env`, because the public explorer blocks server-side requests.

After a deploy, set the four `NEXT_PUBLIC_*` addresses above in your hosting environment, redeploy, and commit `contracts/deployments/4663.json`.

## Database (optional)

Neon Postgres keeps the launch index and scan reports across restarts. Without it the app still works and keeps both in memory.

1. Create a project at https://neon.tech and copy its connection string.
2. Add it to `.env` as `DATABASE_URL=...`. On Vercel, add the same environment variable and redeploy.
3. Restart the app and open `/api/status`. It should show `{"database":"connected"}`.

Tables are created automatically on first use. Treat the connection string as a password and never commit it.

## Vesting, logos, staking and governance

The pages stay hidden until their contracts are deployed. Once, with the deployer key funded with real ETH:

```bash
CONFIRM_MAINNET=yes pnpm contracts:deploy-modules
```

It writes `vestingVault`, `logoRegistry` and `communityFactory` to `contracts/deployments/4663.json`. Commit that file and redeploy the site. To show their source on the explorer, run `pnpm contracts:verify <address> VestingVault` (and `LogoRegistry`, `CommunityFactory`). Pools and treasuries created by users can be verified with `POST /api/verify`.

## Telegram alerts (optional)

Watchlists are stored in the database and checked on a schedule, so alerts arrive while the site is closed.

1. Set up the database above.
2. In Telegram, message @BotFather, send `/newbot` and keep the bot token private.
3. Add these environment variables (on Vercel: for Production, then redeploy): `TELEGRAM_BOT_TOKEN`, `SESSION_SECRET` and `CRON_SECRET`. The last two are long random texts.
4. In the GitHub repository, open Settings, Secrets and variables, Actions. Add the secret `CRON_SECRET` with the same value, and the variable `APP_URL` with your site address.
5. Open the Alerts page, sign in with your wallet, connect Telegram and add a token.

The `Alerts` workflow runs about every 30 minutes and can be delayed by GitHub. Start it by hand from the Actions tab to test. GitHub disables scheduled workflows in public repositories after 60 days without activity.

The scheduled workflow also calls `/api/ai/status?check=1` and `/api/status?check=1`, so GitHub emails you when every AI model, the database, the RPC or the explorer fails. Set `NEXT_PUBLIC_APP_URL` if the site has a custom domain.

Send `/stop` to the bot to disconnect. It takes effect on the next check. The bot must not have a webhook set.


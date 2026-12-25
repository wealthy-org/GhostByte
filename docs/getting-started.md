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

## Deploy the factory

Deploying the factory is optional. It is required for launches to appear in Radar.

```bash
# add DEPLOYER_PRIVATE_KEY=0x... to .env first, then:
CONFIRM_MAINNET=yes pnpm contracts:deploy
pnpm build
```

The script refuses to run without `CONFIRM_MAINNET=yes`, because it spends real ETH and the result cannot be undone. Use a dedicated deployer wallet holding a small amount of ETH, not your personal wallet.

Then publish the source on the explorer:

```bash
pnpm contracts:verify
```

To verify a launched token, run `pnpm contracts:verify 0xTokenAddress FixedSupplyToken`.

The address is saved to `contracts/deployments/4663.json`. Commit that file.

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


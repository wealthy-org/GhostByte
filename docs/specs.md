# Module specs

## Ghost Launch

A fixed-supply ERC-20 with 18 decimals. The full supply is minted once to the creator. There is no owner, mint function or transfer tax.

| Field | Rule |
|---|---|
| Name | 1 to 50 bytes |
| Symbol | 2 to 11 characters, A-Z and 0-9 |
| Supply | 1 to 1,000,000,000,000,000 whole tokens |
| Metadata link | Optional https or ipfs, up to 200 bytes |

## Launch assistant

Drafts fields from one sentence and explains scan reports. With `GEMINI_API_KEY` or `GROQ_API_KEY` set, an AI model writes the text (Gemini first, then Groq); without a key or when a model fails, fixed rules do. Model output is validated, explanations that claim a token is safe are rejected, and the score always comes from the rules. The text you type and the report facts are sent to the model provider.

## Scanner and Shield

Read bytecode and storage at one block and apply the published rules. See [Risk methodology](/docs/risk-methodology).

## Simulator

Previews allocation, cliff and linear vesting over 48 months, and estimates deployment gas. The token contract does not enforce vesting.

## Radar and Alerts

Radar shows the explorer token index and factory launch events. Alerts compare snapshots for owner, supply, code, pause state and score. Telegram alerts also report single transfers of at least 5% of supply (up to the last 90,000 blocks per check).

Liquidity is the WETH held in WETH pools on two mainnet exchanges: Uniswap V2 (`0x8bceaa40b9acdfaedf85adf4ff01f5ad6517937f`) and Aerodrome Slipstream (`0xc63d7338c178e805c544b8f897066bd3bbcbe136`). Both were checked on chain before being added. Pools quoted in USDG, which is where most stock token volume sits, are not counted, so the figure is a floor. Other exchanges are not counted, balances are not tradable depth, and liquidity does not affect the score. Volume is the WETH side of swaps in those pools over about 24 hours, cached for five minutes.

When the explorer has verified source (the implementation's, for proxies), the report lists restricted functions and a few patterns found by text matching. It is informational and does not affect the score.

## Community modules

Missions, Ghost ID and Academy keep progress in the browser. XP has no financial value. Ghost ID can optionally verify wallet ownership with a signature.

## Blocks

- **Fixed supply:** the launch token.
- **Vesting:** `VestingVault` locks any ERC-20. Nothing unlocks during the cliff, then it unlocks linearly. No admin and no revoke.
- **Staking:** `StakingPool` gives voting power for staked tokens and shares rewards that only the community creator can add. An active reward period can never be shortened or slowed.
- **Treasury and governance:** `Treasury` pays out only after a vote by stakers: 1% of the stake to propose, 3 days of voting, a quorum of 4% of total supply, a 3 day timelock and a 14 day window to execute. One execution moves at most 10% of a balance, once every 7 days. A holder of most of the stake can still win every vote; the limits only slow them down and give notice.
- **Communities:** `CommunityFactory` creates a pool and treasury for any token. Anyone can do so, so a community is not endorsed by the token's team.
- **Logos:** `LogoRegistry` stores up to 8 KB per token and author. The app shows only the launcher's logo.

Rebasing tokens are not supported. None of these contracts is audited.

## Server accounts

Signing a message with the wallet starts a one-hour session. While signed in, the server records the scans, Shield reviews, gas estimates, watched tokens and lessons it checks itself, and reads launches from factory events. Each item counts once. This stops edited browser storage from counting, but it does not stop one person using many wallets.

## Security headers

Production responses set a Content Security Policy and refuse to be framed. Scripts may be inline, because Next.js needs that without a per-request nonce. Set `ALLOW_FRAMING=1` only for a preview tool that frames the site.

## Who holds which rights

| Part | Rights |
|---|---|
| Token, factory, vesting vault | No owner or admin. Vesting cannot be revoked. |
| Logo registry | Anyone can store a logo under their own address. The site shows only the launcher's. |
| Staking pool | Only the community creator can add rewards. They cannot withdraw stakes, or shorten or slow an active period. |
| Treasury | Pays only after a vote by stakers, within the limits above. |
| Community factory | Anyone can create a community. No admin. |
| Hosting | Whoever controls the repository, Vercel, the database or the bot token controls the site and alerts, but not on-chain funds. |

## Incident response

The contracts cannot be paused or upgraded. A fix means deploying new contracts and pointing the site to them; funds move only when their owners move them.

1. **Contract bug:** remove its address from `contracts/deployments/4663.json` and redeploy the site, which hides the module. Publish what happened and ask users to unstake or claim where possible. Locked vesting stays on its schedule.
2. **Leaked secret:** replace it (`SESSION_SECRET` signs everyone out; `CRON_SECRET` also in GitHub; bot token through @BotFather; database password; AI key) and redeploy.
3. **Compromised site:** disable the deployment in Vercel first, then rotate every secret and review recent commits.
4. **Wrong or unavailable data:** check `/api/status` and `/api/ai/status?check=1`, then the Vercel function logs.

Before any mainnet use: an independent audit, a public security contact, and faster monitoring than the current scheduled checks.

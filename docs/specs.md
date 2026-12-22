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

Liquidity is the WETH held in WETH pools on three third-party testnet DEXs: Synthra V3, plus one unofficial Uniswap V3 copy and one unofficial V2 copy. Other DEXs and pairs are not counted, balances are not tradable depth, and liquidity does not affect the score. Volume is the WETH side of swaps in those pools over about 24 hours, cached for five minutes.

When the explorer has verified source (the implementation's, for proxies), the report lists restricted functions and a few patterns found by text matching. It is informational and does not affect the score.

## Community modules

Missions, Ghost ID and Academy keep progress in the browser. XP has no financial value. Ghost ID can optionally verify wallet ownership with a signature.

## Blocks

- **Fixed supply:** the launch token.
- **Vesting:** `VestingVault` locks any ERC-20. Nothing unlocks during the cliff, then it unlocks linearly. No admin and no revoke.
- **Staking:** `StakingPool` gives voting power for staked tokens and shares rewards that anyone can add.
- **Treasury and governance:** `Treasury` pays out only after a vote by stakers: 1% of the stake to propose, 1 day of voting, a quorum of 4% of total supply, then a 1 day timelock and a 7 day window to execute.
- **Communities:** `CommunityFactory` creates a pool and treasury for any token. Anyone can do so, so a community is not endorsed by the token's team.
- **Logos:** `LogoRegistry` stores up to 8 KB per token and author. The app shows only the launcher's logo.

Rebasing tokens are not supported. None of these contracts is audited.

## Server accounts

Signing a message with the wallet starts a one-hour session. While signed in, the server records the scans, Shield reviews, gas estimates, watched tokens and lessons it checks itself, and reads launches from factory events. Each item counts once. This stops edited browser storage from counting, but it does not stop one person using many wallets.

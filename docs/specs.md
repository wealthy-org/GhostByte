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

Liquidity is the WETH and token balance of Synthra V3 WETH pools, a third-party testnet DEX. Other DEXs and pairs are not counted, balances are not tradable depth, and liquidity does not affect the score.

## Community modules

Missions, Ghost ID and Academy keep progress in the browser. XP has no financial value. Ghost ID can optionally verify wallet ownership with a signature.

## Blocks

Only the fixed-supply module is available. Vesting, treasury, governance and staking are planned and need audits first.

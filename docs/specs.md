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

Drafts fields from one sentence with fixed rules. No external AI model is connected. All output is validated again and stays editable.

## Scanner and Shield

Read bytecode and storage at one block and apply the published rules. See [Risk methodology](/docs/risk-methodology).

## Simulator

Previews allocation, cliff and linear vesting over 48 months, and estimates deployment gas. The token contract does not enforce vesting.

## Radar and Alerts

Radar shows the explorer token index and factory launch events. Alerts compare snapshots for owner, supply, code, pause state and score.

## Community modules

Missions, Ghost ID and Academy keep progress in the browser. XP has no financial value. Ghost ID can optionally verify wallet ownership with a signature.

## Blocks

Only the fixed-supply module is available. Vesting, treasury, governance and staking are planned and need audits first.

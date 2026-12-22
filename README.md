<p align="center"><img src="apps/web/public/logo.jpg" alt="GHOSTBYTE logo" width="140" /></p>

# GHOSTBYTE V2

Non-custodial token launch and on-chain risk analysis for Robinhood Chain Testnet (chain ID 46630). Pre-launch build, not audited.

**Live demo:** https://ghostbyte-v2.vercel.app<br>
**Token factory:** [`0xC7682B41cD10355D54394934130C650417294E17`](https://explorer.testnet.chain.robinhood.com/address/0xC7682B41cD10355D54394934130C650417294E17) (source verified)

GHOSTBYTE lets you launch a fixed-supply ERC-20 from your own wallet and check what any token contract can do before you trust it.

- **Launch:** describe a token, review the fields, sign. The token has no owner, no mint and no transfer tax.
- **Scan:** bytecode and storage checks at one block, each flag with its evidence and limits, plus pooled liquidity.
- **Watch:** Telegram alerts for owner, supply, code and pause changes, and large transfers.
- **Explain:** plain-language reports by an AI model, with fixed rules as the fallback and as the only source of the score.

## Screenshots

| Landing | Scanner |
|---|---|
| ![Landing page](docs/images/landing.jpg) | ![Scanner report](docs/images/scanner.jpg) |
| **Radar** | **Dashboard** |
| ![Radar](docs/images/radar.jpg) | ![Dashboard](docs/images/dashboard.jpg) |

## Quick start

```bash
pnpm install
cp .env.example .env
pnpm dev                 # web on :3000, API on :4000
```

| Command | Purpose |
|---|---|
| `pnpm test` | Rules, indexer, alerts, assistant and contract tests |
| `pnpm typecheck` | TypeScript checks |
| `pnpm build && pnpm start` | Production build and run |
| `pnpm contracts:compile` | Regenerate ABI and bytecode |
| `pnpm contracts:deploy` | Deploy the factory (needs `DEPLOYER_PRIVATE_KEY`) |
| `pnpm contracts:verify` | Verify the factory source on the explorer |
| `pnpm alerts:worker` | Watch addresses from `WATCH_ADDRESSES` |
| `pnpm test:e2e` | Browser tests on a local chain (first run `pnpm exec playwright install chromium`; run `pnpm build` again afterwards) |

## Deploy to Vercel

One project serves the site and the API. Import the repository and set **Root Directory** to `apps/web`; keep the other settings at their defaults. Add `SESSION_SECRET` (any long random text) as an environment variable. Do not add `DEPLOYER_PRIVATE_KEY` or `API_URL`.

Set `DATABASE_URL` (Neon Postgres) to keep the launch index and scan reports; see [Getting started](docs/getting-started.md). Without it they live in memory. Sign-in challenges and rate limits always live in memory, so they are not shared between serverless instances.

## AI models (optional)

Set `GEMINI_API_KEY` ([Google AI Studio](https://aistudio.google.com/apikey)) and/or `GROQ_API_KEY` ([Groq Console](https://console.groq.com/keys)) as server environment variables. Both have free tiers with rate limits. Gemini is tried first, then Groq, then the built-in rules. `GEMINI_MODEL` and `GROQ_MODEL` override the default model names. Free-tier requests may be used by the provider to improve its products, so check the provider terms before serving real users. Never commit a key.

## Structure

```text
ghostbyte/
├── apps/
│   ├── web/                 # landing, dashboard, wizard, docs
│   └── api/                 # endpoints, auth, rate limiting
├── contracts/
│   ├── src/                 # token and factory
│   ├── test/                # unit, integration, security
│   ├── scripts/             # compile and deployment
│   └── deployments/         # address per chain, no secrets
├── services/
│   ├── scanner/             # risk rules and evidence
│   ├── indexer/             # event ingestion and reorg handling
│   ├── ai/                  # prompts, schema, provider adapter
│   └── alerts/              # change detection and worker
├── packages/
│   ├── shared/              # types, schemas, chain config
│   ├── db/                  # optional Neon Postgres storage
│   └── ui/                  # design system
├── docs/                    # specs, threat model, runbooks
├── .env.example
└── README.md
```

## Documentation

The same pages are available in the app at `/docs`.

- [Getting started](docs/getting-started.md)
- [Architecture](docs/architecture.md)
- [Module specs](docs/specs.md)
- [Risk methodology](docs/risk-methodology.md)
- [API reference](docs/api.md)
- [Threat model](docs/threat-model.md)
- [Runbooks](docs/runbooks.md)

## Module status

| Module | Status | Not included yet |
|---|---|---|
| Launch | Wizard, simulation, wallet deploy, local history | On-chain logo storage, source verification |
| Scanner and Shield | 13 rules, JSON report, Synthra pool liquidity | Source analysis, other DEXs |
| Simulator | Allocation, vesting preview, gas estimate | On-chain vesting |
| Radar | Explorer index, factory events, Synthra pool liquidity | Volume |
| Alerts | In-app checks, console worker, Telegram with large transfers | Discord |
| Missions, Ghost ID, Academy | Browser storage, signature verification | Server accounts, anti-sybil |
| Blocks | Fixed supply | Vesting, treasury, governance, staking |

Without an AI key, drafts and explanations come from fixed rules and templates.

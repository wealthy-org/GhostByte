# Architecture

Contracts are the source of truth. Services hold rules and derived data. No component stores user keys.

## Repository layout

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
│   └── ui/                  # design system
├── docs/                    # specs, threat model, runbooks
├── .env.example
└── README.md
```

## Request flow

```text
Browser -> apps/web -> /api rewrite -> apps/api -> services -> RPC and explorer
Browser -> wallet -> Token Factory -> Fixed Supply ERC-20
```

## Boundaries

| Layer | May do | Must not do |
|---|---|---|
| Web | Build transactions for the wallet to sign | Hold keys |
| API | Read chain data, validate input | Send transactions |
| AI adapter | Draft fields, explain findings | Decide on-chain facts or sign |
| Indexer | Cache factory events | Act as the source of truth |

## Current limits

Rate limits, sign-in challenges and cached AI explanations are kept in memory and reset when the API restarts. Reports and the launch index are too, unless `DATABASE_URL` is set. Volume is not available; liquidity covers Synthra WETH pools only.

# Commit guide

Run from the repository root (`git init` first if needed). One `git add` per file, one commit per feature.

```bash
git add .env.example
git add .gitignore
git add .vercelignore
git add apps/web/next.config.mjs
git add apps/web/package.json
git add apps/web/postcss.config.mjs
git add apps/web/tsconfig.json
git add package.json
git add pnpm-lock.yaml
git add pnpm-workspace.yaml
git add tsconfig.base.json
git add tsconfig.json
git add vitest.config.ts
git commit -m "chore: initialize pnpm monorepo"
```

```bash
git add packages/shared/package.json
git add packages/shared/src/artifacts.ts
git add packages/shared/src/chain.ts
git add packages/shared/src/index.ts
git add packages/shared/src/schema.ts
git add packages/shared/src/simulate.ts
git add packages/shared/src/types.ts
git commit -m "feat(shared): add chain config, schemas and types"
```

```bash
git add apps/web/app/apple-icon.png
git add apps/web/app/favicon.ico
git add apps/web/app/globals.css
git add apps/web/app/icon.png
git add apps/web/app/icon.svg
git add apps/web/app/layout.tsx
git add apps/web/app/not-found.tsx
git add apps/web/app/template.tsx
git add apps/web/public/logo.jpg
git add packages/ui/package.json
git add packages/ui/src/backdrop.tsx
git add packages/ui/src/decode.tsx
git add packages/ui/src/hex-field.tsx
git add packages/ui/src/loader.tsx
git add packages/ui/src/logo.tsx
git add packages/ui/src/theme.css
git add packages/ui/src/ui.tsx
git commit -m "feat(ui): add design system, theme and animated backdrop"
```

```bash
git add contracts/deployments/46630.json
git add contracts/package.json
git add contracts/scripts/compile.mjs
git add contracts/scripts/deploy-factory.mjs
git add contracts/scripts/solc-input.mjs
git add contracts/scripts/verify.mjs
git add contracts/src/FixedSupplyToken.sol
git add contracts/src/TokenFactory.sol
git add contracts/test/anvil.ts
git add contracts/test/factory.integration.test.ts
git add contracts/test/security.test.ts
git add contracts/test/token.unit.test.ts
git add contracts/test/verify-input.test.ts
git commit -m "feat(contracts): add token, factory, scripts, deployments and tests"
```

```bash
git add services/scanner/package.json
git add services/scanner/src/index.ts
git add services/scanner/src/rules.ts
git add services/scanner/src/scan.ts
git add services/scanner/test/rules.test.ts
git add services/scanner/test/schema.test.ts
git commit -m "feat(scanner): add risk rules and block-pinned evidence"
```

```bash
git add services/indexer/package.json
git add services/indexer/src/explorer.ts
git add services/indexer/src/index.ts
git add services/indexer/src/indexer.ts
git add services/indexer/src/launches.ts
git add services/indexer/test/indexer.test.ts
git commit -m "feat(indexer): add event ingestion with reorg handling"
```

```bash
git add services/ai/package.json
git add services/ai/src/draft.ts
git add services/ai/src/index.ts
git add services/ai/src/prompts.ts
git add services/ai/src/provider.ts
git add services/ai/src/schema.ts
git add services/ai/test/draft.test.ts
git commit -m "feat(ai): add draft assistant, prompts and provider adapter"
```

```bash
git add services/alerts/package.json
git add services/alerts/src/detect.ts
git add services/alerts/src/index.ts
git add services/alerts/src/worker.ts
git add services/alerts/test/detect.test.ts
git commit -m "feat(alerts): add change detection and notification worker"
```

```bash
git add apps/api/package.json
git add apps/api/src/app.ts
git add apps/api/src/auth.ts
git add apps/api/src/limit.ts
git add apps/api/src/server.ts
git add 'apps/web/app/api/[...path]/route.ts'
git commit -m "feat(api): add endpoints, wallet auth and rate limiting"
```

```bash
git add apps/web/components/brands.tsx
git add apps/web/components/launch-list.tsx
git add apps/web/components/modules.ts
git add apps/web/components/providers.tsx
git add apps/web/components/storage.ts
git add apps/web/components/toast.tsx
git add apps/web/components/token-icon.tsx
git add apps/web/components/wallet.tsx
git commit -m "feat(wallet): add wallet connection and shared app components"
```

```bash
git add apps/web/app/page.tsx
git add apps/web/components/landing/block-tape.tsx
git add apps/web/components/landing/byte-lens.tsx
git add apps/web/components/landing/footer.tsx
git add apps/web/components/landing/header.tsx
git add apps/web/components/landing/hero.tsx
git add apps/web/components/landing/lifecycle.tsx
git add apps/web/components/landing/module-index.tsx
git add apps/web/components/landing/more.tsx
git add apps/web/components/landing/risk-lab.tsx
git commit -m "feat(landing): add animated landing page"
```

```bash
git add apps/web/app/app/layout.tsx
git add apps/web/app/app/page.tsx
git add apps/web/app/app/template.tsx
git commit -m "feat(dashboard): add app shell and dashboard"
```

```bash
git add apps/web/app/app/scanner/page.tsx
git add apps/web/app/app/shield/page.tsx
git add apps/web/components/scan-view.tsx
git commit -m "feat(scanner-ui): add scanner and shield pages"
```

```bash
git add apps/web/app/app/launch/page.tsx
git add apps/web/app/app/simulator/page.tsx
git commit -m "feat(launch): add launch wizard and simulator"
```

```bash
git add apps/web/app/app/alerts/page.tsx
git add apps/web/app/app/radar/page.tsx
git commit -m "feat(radar): add radar and alerts pages"
```

```bash
git add apps/web/app/app/academy/page.tsx
git add apps/web/app/app/blocks/page.tsx
git add apps/web/app/app/identity/page.tsx
git add apps/web/app/app/missions/page.tsx
git commit -m "feat(community): add missions, identity, academy and blocks"
```

```bash
git add 'apps/web/app/docs/[slug]/page.tsx'
git add apps/web/app/docs/layout.tsx
git add apps/web/app/docs/page.tsx
git add apps/web/components/docs-shell.tsx
git add apps/web/lib/docs.ts
git add docs/api.md
git add docs/architecture.md
git add docs/getting-started.md
git add docs/risk-methodology.md
git add docs/runbooks.md
git add docs/specs.md
git add docs/threat-model.md
git commit -m "feat(docs): add in-app documentation pages"
```

```bash
git add COMMITS.md
git add README.md
git commit -m "docs: update README and commit guide"
```

## Only if the previous layout was already committed

Run this first, then the commits above. It records the removal of the old paths.

```bash
git rm --cached --ignore-unmatch app/api/ai/explain/route.ts
git rm --cached --ignore-unmatch app/api/chains/route.ts
git rm --cached --ignore-unmatch app/api/launches/route.ts
git rm --cached --ignore-unmatch app/api/radar/route.ts
git rm --cached --ignore-unmatch 'app/api/scans/[id]/route.ts'
git rm --cached --ignore-unmatch app/api/scans/route.ts
git rm --cached --ignore-unmatch app/api/simulations/route.ts
git rm --cached --ignore-unmatch 'app/api/tokens/[chainId]/[address]/route.ts'
git rm --cached --ignore-unmatch app/app/academy/page.tsx
git rm --cached --ignore-unmatch app/app/alerts/page.tsx
git rm --cached --ignore-unmatch app/app/blocks/page.tsx
git rm --cached --ignore-unmatch app/app/identity/page.tsx
git rm --cached --ignore-unmatch app/app/launch/page.tsx
git rm --cached --ignore-unmatch app/app/layout.tsx
git rm --cached --ignore-unmatch app/app/missions/page.tsx
git rm --cached --ignore-unmatch app/app/page.tsx
git rm --cached --ignore-unmatch app/app/radar/page.tsx
git rm --cached --ignore-unmatch app/app/scanner/page.tsx
git rm --cached --ignore-unmatch app/app/shield/page.tsx
git rm --cached --ignore-unmatch app/app/simulator/page.tsx
git rm --cached --ignore-unmatch app/app/template.tsx
git rm --cached --ignore-unmatch app/globals.css
git rm --cached --ignore-unmatch app/icon.svg
git rm --cached --ignore-unmatch app/layout.tsx
git rm --cached --ignore-unmatch app/not-found.tsx
git rm --cached --ignore-unmatch app/page.tsx
git rm --cached --ignore-unmatch app/template.tsx
git rm --cached --ignore-unmatch components/brands.tsx
git rm --cached --ignore-unmatch components/hex-field.tsx
git rm --cached --ignore-unmatch components/landing/features.tsx
git rm --cached --ignore-unmatch components/landing/footer.tsx
git rm --cached --ignore-unmatch components/landing/header.tsx
git rm --cached --ignore-unmatch components/landing/hero.tsx
git rm --cached --ignore-unmatch components/landing/live-strip.tsx
git rm --cached --ignore-unmatch components/landing/more.tsx
git rm --cached --ignore-unmatch components/landing/story.tsx
git rm --cached --ignore-unmatch components/landing/visuals.tsx
git rm --cached --ignore-unmatch components/logo.tsx
git rm --cached --ignore-unmatch components/modules.ts
git rm --cached --ignore-unmatch components/providers.tsx
git rm --cached --ignore-unmatch components/scan-view.tsx
git rm --cached --ignore-unmatch components/storage.ts
git rm --cached --ignore-unmatch components/toast.tsx
git rm --cached --ignore-unmatch components/ui.tsx
git rm --cached --ignore-unmatch components/wallet.tsx
git rm --cached --ignore-unmatch lib/artifacts.ts
git rm --cached --ignore-unmatch lib/chain.ts
git rm --cached --ignore-unmatch lib/launches.ts
git rm --cached --ignore-unmatch lib/rules.ts
git rm --cached --ignore-unmatch lib/scan.ts
git rm --cached --ignore-unmatch lib/server.ts
git rm --cached --ignore-unmatch lib/simulate.ts
git rm --cached --ignore-unmatch lib/store.ts
git rm --cached --ignore-unmatch lib/token.ts
git rm --cached --ignore-unmatch next.config.mjs
git rm --cached --ignore-unmatch postcss.config.mjs
git rm --cached --ignore-unmatch public/logo.jpg
git rm --cached --ignore-unmatch scripts/compile.mjs
git rm --cached --ignore-unmatch scripts/deploy-factory.mjs
git rm --cached --ignore-unmatch tests/contracts.test.ts
git rm --cached --ignore-unmatch tests/rules.test.ts
git rm --cached --ignore-unmatch tests/token.test.ts
git commit -m "refactor: move to monorepo layout"
```

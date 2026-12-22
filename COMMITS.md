# Commit guide

Run inside `ghostbyte/`, after `git init`.

```bash
git add package.json
git add pnpm-lock.yaml
git add pnpm-workspace.yaml
git add tsconfig.json
git add next.config.mjs
git add postcss.config.mjs
git add .gitignore
git add .env.example
git commit -m "chore: initialize Next.js project with pnpm and TypeScript"

git add public/logo.jpg
git add app/icon.svg
git add app/globals.css
git add app/layout.tsx
git add app/template.tsx
git add components/logo.tsx
git add components/brands.tsx
git add components/ui.tsx
git add components/toast.tsx
git add components/providers.tsx
git add components/storage.ts
git add lib/chain.ts
git commit -m "feat(brand): add logo, theme and shared animated UI"

git add components/wallet.tsx
git commit -m "feat(wallet): add EIP-6963 connection and network switching"

git add contracts/src/FixedSupplyToken.sol
git add contracts/src/TokenFactory.sol
git add scripts/compile.mjs
git add scripts/deploy-factory.mjs
git add lib/artifacts.ts
git commit -m "feat(contracts): add fixed-supply token, factory and scripts"

git add app/page.tsx
git add app/not-found.tsx
git add components/hex-field.tsx
git add components/modules.ts
git commit -m "feat(landing): add animated landing page"

git add app/app/layout.tsx
git add app/app/template.tsx
git add app/app/page.tsx
git add app/api/chains/route.ts
git commit -m "feat(dashboard): add app shell and live dashboard"

git add lib/rules.ts
git add lib/scan.ts
git add lib/store.ts
git add lib/server.ts
git add app/api/scans/route.ts
git add "app/api/scans/[id]/route.ts"
git add "app/api/tokens/[chainId]/[address]/route.ts"
git add app/api/ai/explain/route.ts
git add components/scan-view.tsx
git add app/app/scanner/page.tsx
git commit -m "feat(scanner): add block-pinned risk scanner and explanations"

git add app/app/shield/page.tsx
git commit -m "feat(shield): add rule catalogue and evidence view"

git add lib/token.ts
git add app/app/launch/page.tsx
git commit -m "feat(launch): add launch wizard and assistant"

git add lib/simulate.ts
git add app/api/simulations/route.ts
git add app/app/simulator/page.tsx
git commit -m "feat(simulator): add tokenomics preview and gas estimate"

git add lib/launches.ts
git add app/api/launches/route.ts
git add app/api/radar/route.ts
git add app/app/radar/page.tsx
git commit -m "feat(radar): add token feed and factory launch events"

git add app/app/alerts/page.tsx
git commit -m "feat(alerts): add watchlist and in-app alerts"

git add app/app/missions/page.tsx
git commit -m "feat(missions): add learning missions"

git add app/app/identity/page.tsx
git commit -m "feat(identity): add local wallet profile and badges"

git add app/app/academy/page.tsx
git commit -m "feat(academy): add lessons and quizzes"

git add app/app/blocks/page.tsx
git commit -m "feat(blocks): add contract module catalog"

git add vitest.config.ts
git add tests/rules.test.ts
git add tests/token.test.ts
git add tests/contracts.test.ts
git commit -m "test: cover rules, assistant and contracts"

git add README.md
git add COMMITS.md
git commit -m "docs: add README and commit guide"
```

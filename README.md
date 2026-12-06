# angbao.
Ideas are cheap. Conviction isn't.

Angbao helps a portfolio lead decide which research deserves funding and which financial intentions can be executed under a common mandate. The decision room asks which agent gets the next research dollar. Its default simulation funds euro obligations from a USDC treasury.

[Open the live treasury workspace](https://angbao-agentic-market-eth-global.vercel.app). In the decision room, switch between Independent and Coordinated to see which research request wins. Open Partner connections → Hedera to inspect the AI-selected swap and verify its receipt without a wallet.

## Event provenance
This new implementation begins in this repository. The team supplied a December 6 planning discussion and six Markdown planning notes before implementation. No prior Angbao application code, brand assets or customer data were imported. Event eligibility is subject to organizer review. The swap described below settled on Hedera testnet. No mainnet settlement or realized investment return is claimed. Organizers determine eligibility.

## Run the workspace
Use Node 22.12 or later and npm. No credentials are needed to start, replay decisions or request live public quotes.
```sh
npm ci
npm run dev
npm test
npm run build
npm ci --prefix integrations/hedera && npm test --prefix integrations/hedera
npm ci --prefix integrations/evm && npm test --prefix integrations/evm
npx playwright install chromium --only-shell
npx playwright test
```
Open the local URL Vite prints. Compare Independent and Coordinated, inspect the research estimate, edit strategy size or the mandate, save a replay, then reopen it in Run history. Browser-local storage is confined to the current origin and browser. Decisions are not synchronized between teammates. Partner connections reads real public test networks through read-only server functions. There is no hosted signing endpoint.

## How decisions work
The default two-desk simulation compares a 120,000 USDC sale against a 60,000 USDC purchase. With a shared $0.60 budget, the opposing intent changes which research gets funded. Try the shared-report scenario, compare USDC/EURC currency quotes, simulate an invoice swap, or replay the November market observations. See the [research allocation, currency routing and historical replay methods](docs/treasury-workflow.md). Historical HBAR records retain their original units and provenance.

## Partner evidence
- **Hedera** · The local [reserve agent](integrations/hedera/reserve-agent.mjs) compared hold, half and full, chose half and triggered one protected SaucerSwap testnet order. The [model decision and settlement](integrations/hedera/evidence/ai-reserve-decision.json) and [public mirror receipt](https://testnet.mirrornode.hedera.com/api/v1/contracts/results/0xc8daded12408c28b71f9a234af380f539728d565b7428c996fbe958d9a6c211a) document the same action. Input was 0.005 test HBAR, output 0.011920 units of token 0.0.5449, and network fee 0.25040862 test HBAR. The resulting reserve was 0.035741. The separate [original AI hold](integrations/hedera/evidence/inventory-target-hold.json) and [older deterministic swap](integrations/hedera/evidence/planner-settlement.json) retain their original attribution. See the [setup, mandate and verification instructions](integrations/hedera/README.md).
- For the invoice ticket, inspect the [Base mainnet exact-output Uniswap calls and route ranking](https://github.com/ryanteoyx/Angbao-Agentic-Market-Eth-Global/blob/1af4aa02a9538e9b21da07ce2dfc824568b6c579/api/currency-quotes.mjs#L9-L22).
- [Uniswap route comparison](https://github.com/ryanteoyx/Angbao-Agentic-Market-Eth-Global/blob/9c266c3/api/uniswap-quote.mjs#L23-L46). Compare same-asset, same-block quotes after estimated L2 gas. [Recorded public quote](integrations/evm/evidence/uniswap-quote.json). No trade or fill is implied.
- [ParticleCS governed-account runner](integrations/evm/governance.mjs) and [independent public receipt verification](api/bloxchain-status.mjs). [Local fork rehearsal](integrations/evm/evidence/local-fork-rehearsal.json). The [public Base Sepolia record](integrations/evm/evidence/base-sepolia-governance.json) includes the account mint and both policy receipts. Open Partner connections → ParticleCS to inspect them and run independent RPC verification.
- [Contributor feedback](FEEDBACK.md), [EVM runbook](integrations/evm/README.md), [AI attribution](AI_USAGE.md) and [submission checklist](docs/submission.md).

## Architecture and deployment
React and Vite render a static workspace with locally hosted Geist fonts. The Node functions under api/ read supported public networks, including Base mainnet for indicative currency quotes. All signatures are restricted to local operator tools. Vercel should use the Vite preset, root directory, npm run build and dist. Do not add signer keys to Vercel. Supabase is unnecessary for the browser-local demonstration. Shared authentication, hosted secret custody and multi-user persistence are out of scope.

## License

The team-owned source code is available under the [ISC License](LICENSE). Third-party components retain their respective licenses, including the [Geist fonts](public/fonts/LICENSE.txt).

[Pre-recording product acceptance checklist](docs/product-readiness.md)

[Planning files and implementation history](specs/provenance.md)

# Angbao

**Which agent gets the next research dollar?** Angbao is a treasury workspace for a small team funding euro obligations from USDC. One desk wants to sell 120,000 USDC. Another wants to buy 60,000. Before either desk pays for a liquidity report, the treasury lead can see what the two desks actually need from the market.

[Open the decision room](https://angbao-agentic-market-eth-global.vercel.app) and compare **Independent → Coordinated**. The shared mandate lets the desks offset their orders. With half the sale left, the same liquidity report falls from $1.00 to $0.50 in modeled decision value. It costs $0.70 including delay. The settlement agent now gets funded because learning whether the payment window is open can still change which batch to use. Its expected benefit after costs is $0.23.

That reversal is the product. Seeing another desk’s intent changes what the team should spend money learning. The team can inspect the assumptions, try a hypothetical finding and save the reasoning. All research prices and payoffs here are illustrative.

[Watch the team’s 3:40 narrated product walkthrough](https://angbao-agentic-market-eth-global.vercel.app/watch.html). It covers the modeled research budget, the separate model-selected Hedera swap, ParticleCS authority and Uniswap quotes.

## Follow the decision

| In the app | What to inspect |
|---|---|
| Decision room | Compare both modes. Only the purchase price draws on the $0.60 cash budget. Delay still counts against the value of a request. |
| Payment window → Run history | Select a hypothetical open or delayed window and save a snapshot. Batch selection and the decision to hold FX are separate. Nothing pays the invoice. |
| Partner connections → Hedera | Inspect the model’s three choices, its half-size decision, the executor’s actual testnet swap and its public receipt. |
| Partner connections → ParticleCS | Compare two actors submitting identical signed instructions. The account enforces different permissions. |
| Currency swaps → Partner connections → Uniswap | Compare indicative USDC costs for an exact EURC invoice, then inspect the separate testnet pool comparison. Neither screen signs a swap. |

**Technical reading:** [Value of information, actor coordination and budget optimization](docs/decision-model.md) · [Currency routing and replay methods](docs/treasury-workflow.md) · [Setup and evidence below](#partner-evidence).

## Track alignment

| Target in priority order | How a judge can verify the fit | Scope and remaining requirements |
|---|---|---|
| Hedera · Smartest DeFi Agent | The [local model decision](integrations/hedera/evidence/ai-reserve-decision.json) uses reserve balance, executable sizes and bounded quotes. The model selected half. The executor submitted that size on SaucerSwap. The [Hedera mirror](https://testnet.mirrornode.hedera.com/api/v1/contracts/results/0xc8daded12408c28b71f9a234af380f539728d565b7428c996fbe958d9a6c211a) independently confirms execution. | A recorded testnet action. The separate earlier AI hold and planner swap do not support the AI-execution claim. Include the decision and receipt in the human-narrated video. |
| ParticleCS · Best Governed Agentic App with Bloxchain Protocol | An owner signed a token allowlist change. The researcher’s [submission reverted](https://sepolia.basescan.org/tx/0xe621e6be0a38b8966ea8faa193e691673b8355727678eaeae20f319cb115a9b2). The authorized broadcaster’s [submission succeeded](https://sepolia.basescan.org/tx/0x89a5b97ac27a4ba9acddb12eba7214c3f408624f9db176184dd5aa00a7ebcad5). The verifier checks the inner result and allowlist. | A governed Base Sepolia account. It does not control the Hedera signer. Link [feedback](FEEDBACK.md) in the builder form and confirm completion separately. |
| Uniswap Foundation · Build with Uniswap | The invoice ticket [reads v3 exact-output quotes](api/currency-quotes.mjs) on Base mainnet and compares eligible direct pools with Velora when available. A [separate QuoterV2 comparison](api/uniswap-quote.mjs) ranks WETH → test USDC fee tiers on Base Sepolia after estimated L2 gas. | Direct protocol integration for price discovery. The invoice simulator excludes fees such as gas. No Uniswap fill is claimed. Include the code links and [developer feedback](FEEDBACK.md) in the submission and complete the developer form. |

See [official ETHGlobal prize criteria](https://ethglobal.com/events/agenticmarkets/prizes). Organizer review determines eligibility. The three integrations demonstrate different decisions on different networks.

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

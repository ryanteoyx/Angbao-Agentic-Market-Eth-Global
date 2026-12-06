# angbao.
Ideas are cheap. Conviction isn't.

Angbao helps a portfolio lead decide which research deserves funding and which financial intentions can be executed under a common mandate. Two strategies, one treasury, a decision record.

## Event provenance
This new implementation begins in this repository. The team supplied a December 6 planning discussion and six Markdown planning notes before implementation. No prior Angbao application code, brand assets or customer data were imported. Event eligibility is subject to organizer review. No partner qualification, live settlement or financial performance is implied.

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
Open the local URL Vite prints. Compare Independent and Coordinated, inspect the research estimate, edit strategy size or the mandate, save a replay, then reopen it in Run history. Browser-local storage is confined to the current origin and browser. Decisions are not synchronized between teammates. Partner connections reads real public test networks through three server functions. There is no hosted signing endpoint.

## How decisions work
The illustrative two-state model assigns a 50% chance to each depth state. At 120 HBAR, a trade's assumed payoffs are +$4 and −$6 and a signal classifies either state correctly 80% of the time. The best unaided action is hold. Following a favorable signal has $2 expected value, occurs half the time, and gives $1 gross expected decision value. The model scales payoffs linearly with relevant exposure. After a compatible 60 HBAR purchase offsets a 120 HBAR sale in one treasury, gross research value falls to $0.50 against $0.70 acquisition and delay. The simulation switches to Skip. Independent mode values research for the sell desk only and withholds combined execution. No synthetic savings are booked as P&L.

## Partner evidence
- [Hedera adapter and operator](integrations/hedera/README.md). [Agent decision record](integrations/hedera/evidence/local-ai-decision.json). A local Qwen model evaluated two observed testnet quotes and chose hold. A separate owner-authorized [rule-based reserve planner swap](integrations/hedera/evidence/planner-settlement.json) settled on testnet. The neural model did not select or execute that transaction.
- [Uniswap route comparison](https://github.com/ryanteoyx/Angbao-Agentic-Market-Eth-Global/blob/9c266c3/api/uniswap-quote.mjs#L23-L46). Compare same-asset, same-block quotes after estimated L2 gas. [Recorded public quote](integrations/evm/evidence/uniswap-quote.json). No trade or fill is implied.
- [ParticleCS governed-account runner](integrations/evm/governance.mjs) and [independent public receipt verification](api/bloxchain-status.mjs). [Local fork rehearsal](integrations/evm/evidence/local-fork-rehearsal.json). The [public Base Sepolia record](integrations/evm/evidence/base-sepolia-governance.json) includes the account mint and both policy receipts. Open Partner connections → ParticleCS to inspect them and run independent RPC verification.
- [Contributor feedback](FEEDBACK.md), [EVM runbook](integrations/evm/README.md), [AI attribution](AI_USAGE.md) and [submission checklist](docs/submission.md).

## Architecture and deployment
React and Vite render a static workspace with locally hosted Geist fonts. The Node functions under api/ read allowlisted testnet protocols. All signatures are restricted to local operator tools. Vercel should use the Vite preset, root directory, npm run build and dist. Do not add signer keys to Vercel. Supabase is unnecessary for the browser-local demonstration. Shared authentication, hosted secret custody and multi-user persistence are out of scope.

## License

The team-owned source code is available under the [ISC License](LICENSE). Third-party components retain their respective licenses, including the [Geist fonts](public/fonts/LICENSE.txt).

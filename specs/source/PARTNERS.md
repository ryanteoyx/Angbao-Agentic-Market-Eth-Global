# Partner tracks and SDK gates

Recommended: Hedera + ParticleCS + Uniswap. Combined stated prize pools $18,750, not expected winnings. ENS fallback for Uniswap; do not select four partners. Tachi deferred. From Scratch eligibility and finalist availability must be confirmed.

## Hedera — anchor ($14,000 across two bounties)
Smartest DeFi Agent: primary. Actual AI-driven decision and Hedera DeFi transaction, inputs, rationale, explorer proof.
Most Profitable Agent: conditional on genuine independent external revenue and actual paid operating input; dedicated account and reconciled revenue/cost records. No self-payments, simulated profit or testnet money represented as real revenue.

Candidate packages (verify package names, releases and peer dependencies before installing):
- @hiero-ledger/sdk
- @hashgraph/hedera-agent-kit
- @hashgraph/hedera-agent-kit-ai-sdk
- ai
- hak-saucerswap-plugin
- @x402/core, @x402/fetch, @x402/express, @x402/hedera (optional paid service)

Use Agent Kit for tools, SaucerSwap for market data/quotes/swaps, SDK for transfers and HCS commitments, Mirror Node/HashScan for reconciliation. Blocky402 for paid services if compatible. A paid portfolio/liquidity assessment is the proposed service. Verify credentials, funds, plugin compatibility and actual input purchases.

Resources:
- https://github.com/hashgraph/hedera-agent-kit-js
- https://github.com/hedera-dev/hak-saucerswap-plugin
- https://blocky402.com/docs/quickstart/
- https://api.testnet.blocky402.com (testnet)
- https://api.blocky402.com (mainnet)

## ParticleCS — Best Governed Agentic App ($1,750)
Use latest official SDK/contracts and supported deployment addresses. Deploy governed account. Separate research, owner/reviewer and execution authority. Prove an allowed and rejected operation on-chain; a UI rejection is insufficient. Include feedback file and form.

Candidate packages: @bloxchain/sdk, @bloxchain/contracts, viem. Relevant documented components from prior discussion: BasicFactory, SecureOwnable, RuntimeRBAC, GuardController, resolveOfficialNetwork, getOfficialBasicMint. Check installed signatures and examples.

Critical gate: prior research identified a one-day direct approval timelock. Verify a supported independent-signature meta-transaction flow; do not bypass authorization. Do not rely on experimental unaudited examples for live funds. Bloxchain on an EVM network does not automatically govern Hedera transactions.

- https://github.com/PracticalParticle/Bloxchain-Protocol
- https://github.com/PracticalParticle/Bloxchain-Protocol/blob/main/official-deployed-addresses.json
- https://docs.bloxchain.app/developers
- https://forms.gle/DKkTisEkeEeh7nay7 (feedback link from prior discussion; verify)

## Uniswap — Build with Uniswap ($3,000)
Meaningful Trading API or protocol integration, public repo, relevant code links, FEEDBACK.md and developer feedback form. Avoid custom hooks for MVP.

Use server-side API key and viem. Prior discussion listed base URL https://trade-api.gateway.uniswap.org/v1 and endpoints POST /check_approval, /quote, /swap; verify current schema. Use supported AMM path on testnet, not assumed UniswapX support. Obtain quote, validate mandate, prepare transaction, authorize, submit and reconcile. Test contract account and Permit2 compatibility. If Bloxchain and Uniswap direct execution fails, demonstrate separate operations transparently; verify whether quote-only integration qualifies before relying on it.

- https://developers.uniswap.org/docs/trading/swapping-api/start-building/integration-guide
- https://developers.uniswap.org/docs/trading/swapping-api/supported-chains
- https://developers.uniswap.org/dashboard
- https://developers.uniswap.org/hackathon-feedback

## ENS fallback ($5,000)
Only if live discovery is feasible and useful: actual registered name/subname, capability records, resolve payment/service endpoint and invoke an external specialist. Use internal IDs regardless. Verify ENSv2 requirements and live deployment. Do not assume draft ENSIPs are finalized.
- https://docs.ens.domains/
- https://github.com/ensdomains/ens-cli

All requirements and links above are carried forward from the preceding discussion, not newly verified in this packaging turn. Official event rules prevail.

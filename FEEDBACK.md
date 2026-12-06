# Integration feedback
## Uniswap
We queried QuoterV2 for the same WETH input and test USDC output at a pinned Base Sepolia block. Some fee-tier pools can revert or have no eligible liquidity. Keeping each quote independent lets the desk rank the remaining options and abstain if none are available. Explicit block, quote lifetime and consistent units make the comparison reproducible. Quoter gas is not all-in gas. We expose L1 data fees, approval cost and realized fill as exclusions.
## ParticleCS
The deployment catalog and deterministic factory make the account and implementation independently inspectable. A successful outer receipt is insufficient for a meaningful policy change. We inspected the inner transaction status and allowlist before and after, rehearsed a researcher rejection and compared the same calldata from an authorized broadcaster. Separate network-specific mint gas guidance and a concise end-to-end example covering these conditions would improve onboarding.
## Hedera
The quote and chain receipt answer different questions. Our adapter pins chain 296, checks token order and reserves, and preserves a timestamped decision record. Token association and the distinction between EVM native value and router tinybar units are particularly important for a first testnet run.

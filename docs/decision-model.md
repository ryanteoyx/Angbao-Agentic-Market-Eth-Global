# How Angbao prices a question

The treasury lead has two decisions this morning. Should the euro desk trade its requested size or hold? Should the settlement desk use the current batch or wait? Research earns a place in the budget only if its answer can improve one of those choices.

## Expected value before paying for a signal

Let θ be the unknown state, S a possible signal, A the authorized actions and u(a,θ) the modeled dollar payoff. The expected value of sample information is

    EVSI = Σs P(s) max[a∈A] Σθ P(θ|s) u(a,θ)
           − max[a∈A] Σθ P(θ) u(a,θ).

The first term lets the lead choose after hearing the signal. The second prices the best choice available today. Hold or wait pays zero. Both examples assume two equally likely states and a symmetric 80% accurate signal. Each signal therefore occurs half the time. A favorable signal assigns 80% probability to the good state. An adverse one assigns 20%.

| Decision at full size | Act now without evidence | Act after favorable signal | Act after adverse signal | Gross value of the signal |
|---|---:|---:|---:|---:|
| Trade, with +$4 deep or −$6 thin | −$1 → hold | 0.8 × 4 − 0.2 × 6 = $2 → trade | 0.2 × 4 − 0.8 × 6 = −$4 → hold | ½ × $2 + ½ × $0 − $0 = **$1.00** |
| Use current batch, with +$3.20 open or −$4 delayed | −$0.40 → wait | 0.8 × 3.20 − 0.2 × 4 = $1.76 → use batch | 0.2 × 3.20 − 0.8 × 4 = −$2.56 → wait | ½ × $1.76 + ½ × $0 − $0 = **$0.88** |

The [engine](../src/engine.js) implements the simplified values for these fixed assumptions. Depth payoffs scale linearly with eligible size, giving $1 × |external order| / 120,000 USDC. Settlement value is fixed at $0.88. These are scenario parameters. A production estimate would need measured signal reliability, desk-specific payoffs, timing and execution costs. In this simulation a zero or over-limit order has zero depth-research value because neither finding can authorize that size.

## How the agents coordinate

1. The euro and dollar desk roles supply signed-direction intentions as scenario inputs. Independent review values the depth report for the euro desk’s full sale. Gross volume across both desks is 180,000 USDC.
2. The lead’s common-mandate setting controls matching. In Coordinated mode, 60,000 USDC of the 120,000 sale can satisfy the other desk. External exposure falls to a 60,000 sale. A single compatibility flag models the shared mandate and window. There is no discovery of beneficial ownership or on-chain internal transfer.
3. The depth and settlement roles each propose a question. For each request the [allocator](../src/funding.js) scores gross value minus acquisition price minus delay cost. It compares buying nothing, either request alone, or both. Only acquisition prices count against cash. Among positive-value, affordable portfolios it chooses the largest total net value, preferring the lower spend on a tie.
4. The decision room exposes the winning request and the alternative it displaces. A shared report is one acquisition with multiple consumers. The operator can select a hypothetical finding, then save the funding and action together in browser history. No research agent is contacted or paid.

| With $0.60 cash | Liquidity report | Settlement check | Allocation |
|---|---:|---:|---|
| Independent | $1.00 − $0.60 − $0.10 = **+$0.30** | $0.88 − $0.55 − $0.10 = **+$0.23** | Fund depth. Settlement is useful but deferred. |
| Coordinated | $0.50 − $0.60 − $0.10 = **−$0.20** | **+$0.23**, unchanged | Skip depth. Fund settlement. Cash left is $0.05. |

The allocator assumes additive values for distinct questions. It does not estimate correlations, negotiate between independent owners or predict realized returns. The replay models several roles in one deterministic process. The actual AI inference runs in the separate Hedera reserve workflow.

## Architecture and trust boundaries

| Layer | Responsibility and source |
|---|---|
| Browser | [React workspace](../src/main.jsx) stores scenario inputs and snapshots per browser. [Funding room](../src/FundingRoom.jsx) shows the allocator's output. No hosted custody or shared team database. |
| Read-only functions | [Invoice quotes](../api/currency-quotes.mjs), [testnet pool comparison](../api/uniswap-quote.mjs), [Hedera quote](../api/hedera-quote.mjs) and [Bloxchain status](../api/bloxchain-status.mjs) expose observations. Protocol failures can leave no eligible quote. |
| Local Hedera operator | [Reserve agent](../integrations/hedera/reserve-agent.mjs) evaluates hold, half and full against a target. In the recorded run the model picked half. A locally controlled executor enforced the mandate, signed and reconciled the result. The browser only inspects evidence. |
| Local EVM operator | [Governance runner](../integrations/evm/governance.mjs) exercises an Account on Base Sepolia. The [evidence record](../integrations/evm/evidence/base-sepolia-governance.json) identifies the contract, roles and both transactions. |

To reproduce the economic behavior without a wallet, run the [funding](../tests/funding.test.mjs) and [engine](../tests/engine.test.mjs) tests with npm test from the repository root. For network verification, use the separate operator runbooks linked from the [README](../README.md).

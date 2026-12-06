# Modular technical architecture

Use TypeScript-first modular monolith: Next.js, React, Tailwind/shadcn, Vercel AI SDK, SQLite or PostgreSQL, viem. Deterministic economic calculations. Reuse existing hosting. Avoid microservices and arbitrary code execution in MVP.

```
app/                        # mission, intelligence, execution, governance, economics
lib/domain/                 # principal, mandate, task, evidence, intent, economic event
lib/economics/              # VoI, allocation, risk, execution cost, performance
lib/agents/                 # research, risk, execution
lib/providers/hedera/
lib/providers/bloxchain/
lib/providers/uniswap/
lib/providers/payments/
scripts/                    # smoke tests per integration
specs/
tests/
README.md
FEEDBACK.md
AI_USAGE.md
```

Domain/economics modules must not depend on blockchain SDKs. Provider interfaces expose capabilities (chain, asset, order type, signing, settlement), quote/prepare/submit/reconcile for execution, propose/approve/execute/status for governance, and payment/identity/data/audit operations. No signing access for untrusted model outputs. Validate normalized intents and transaction calldata before authorization. Maintain secrets server-side; use testnet and limited funds for demos.

## Canonical data
Principal, agent, thesis, mandate, task, experiment, evidence, account, financial intent, proposal, economic event, receipt, performance. Store input provenance, timestamps, model/tool versions, costs and actual vs simulated status. Private data off-chain; publish only appropriate evidence commitments and receipts. On-chain records do not prove off-chain claims are true.

## Economic engine
Task request: decision affected, uncertainty, modeled signal reliability/payoff, quoted cost, deadline, dependencies. Recalculate marginal value after each evidence update; reserve budget before running. Reject stale/duplicate or low-value tasks. Portfolio engine validates return hurdle and exposure. Execution engine compares eligible quotes for same assets/network/constraints, not unrelated cross-chain markets. Risk engine revises proposals after new evidence. Ledger reconciles actual expenses and receipts.

## Commercial evolution
Payment: Hedera plus alternatives as demanded. Identity: internal IDs, optional ENS/ERC-8004 and A2A/MCP metadata. Governance: compare Bloxchain with Safe/Zodiac, never assume account migration is automatic. Execution: Uniswap, SaucerSwap, potentially 0x/CoW/Jupiter/CEX. Runtime: durable jobs, isolated experiments, quantitative libraries. Evaluate security, custody, coverage, reliability, costs and portability before production. No real customer custody or capital pooling without appropriate security and regulatory assessment.

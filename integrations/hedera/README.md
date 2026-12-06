# Hedera treasury execution

A public adapter reads a pinned Hedera testnet block and compares the SaucerSwap v1 router quote with its pool reserves. A separate operator CLI asks a local or hosted model to choose hold, half-size or full-size for a residual treasury sale. On an explicitly authorized run, a dedicated testnet account can execute a slippage-protected HBAR → test USDC swap. Never use a mainnet key.

## Read a live quote

Requires Node 22+. No key, provider account, npm dependency or wallet is required for this command.

```sh
node integrations/hedera/cli.mjs quote 0.01
```

The quote, pair ordering and reserves are read at the same block. Setups without the correct chain, pair, nonzero minimum output and fresh block fail closed. Quotes expire 60 seconds after the observed block. `priceImpactBps` includes the AMM fee relative to reserve mid-price. Test USDC on this pool is a test asset. It cannot establish a dollar price or profitability. The sample in `evidence/read-only-quote.json` is historical. It is not a fill.

## Ask the agent

The local operator controls the objective, maximum input and total permitted execution cost. Fixed code controls recipients, routing and calldata. The model chooses among three bounded actions using current full and half-size quotes. Model input contains no signer, account credentials or private keys. An optional owner-supplied objective may be sent to the selected AI provider.

With a local llama.cpp server, use a compatible instruction-tuned GGUF already on your machine, or obtain your own licensed model. For example, start the server in a second terminal:

```sh
llama-server --model "$MODEL_GGUF" --host 127.0.0.1 --port 18992 --ctx-size 3072
export ANGBAO_LLAMA_MODEL=local
node integrations/hedera/cli.mjs decide 0.01
```

Alternatively set `ANGBAO_OLLAMA_MODEL` for a local Ollama server, or set `OPENAI_API_KEY` and `ANGBAO_OPENAI_MODEL` for an account with structured JSON support. If using both a local and a hosted service the local service takes precedence. No externally supplied inference server URL is supported. If the agent holds, the run ends without requesting signature. No model or malformed AI output returns an error, never an invented recommendation. The encoded mandate can reject an AI recommendation.

## Operator-only testnet swap

The browser has no signer. Use a dedicated funded Hedera testnet ECDSA account, already associated with the particular test USDC token `0.0.5449`. Do not use this as a hosted, unauthenticated write endpoint. Store the private key only in a private shell environment or secret manager under `HEDERA_TESTNET_ECDSA_KEY`. Never send it to another person or paste it into a chat, public frontend or GitHub. The sample environment file contains identifiers only. npm does not automatically load it.

From this integration directory:

```sh
npm ci
npm test
# Set the model environment and test-only key privately in your shell first.
# This command authorizes the bounded actual spend, including testnet fees.
node cli.mjs execute 0.01 --confirm-testnet treasury-review-001
```

The size cap is one test HBAR per invocation. The signer and output recipient are the same account. The router's minimum amount includes a fixed 50 bp slippage bound. The default quote cost ceiling is 50 bp including the AMM fee and can be lowered with `ANGBAO_MAX_IMPACT_BPS`. The operator must allow network fees up to four additional test HBAR, even on a failed transaction. Gas is estimated, chain ID must be 296, quote deterioration is rejected and the swap has a short deadline. EVM transaction value uses 18 decimals; v1 router HBAR quotes use 8 decimals. Run one writer at a time for a given wallet.

Before broadcasting, the CLI writes a local owner-readable record with the signed transaction hash but no private key or signed serialized transaction. The one-time decision ID is reserved first. A transport failure may leave a transaction pending; never create a replacement ID until a human reconciles it. Set `ANGBAO_RUN_DIR` to durable private storage for operator use.

```sh
node cli.mjs reconcile 0xYOUR_64_HEX_TRANSACTION_HASH
```

For the prize submission, inspect the full public receipt, input and token transfer evidence on the mirror node/HashScan. Link it to this same run's objective, timestamp, AI model, choice, exact quote and result. A rehearsal, predicted receipt or third-party transaction is not Angbao evidence. Rejected model/mandate decisions are application-level rejections and cannot prove ParticleCS on-chain enforcement.

## Deployment and verification

The public read adapter `read.mjs` can be imported by a serverless function and has no third-party code. Expose only `getHederaQuote(amountHbar)` in the public web app. Wallet credentials, operator model selection and the transaction journal belong outside the public preview. Production custody, multi-user signing, reconciled P&L, cross-account clearing and profitable investment returns are outside this testnet adapter.

The tests exercise the quote ABI and network identity, stale blocks, unexpected pairs, insufficient output, size and price limits, quote deterioration, model decisions and missing AI configuration. Automated tests use fixtures and never fund or sign a live account.

## Sources

- [SaucerSwap contract deployments](https://docs.saucerswap.finance/developerx/contract-deployments)
- [Hedera developer plugin network defaults](https://github.com/hedera-dev/hak-saucerswap-plugin/blob/main/src/networks.ts) and [router swap call](https://github.com/hedera-dev/hak-saucerswap-plugin/blob/main/src/tools/swap.ts)
- [Hedera testnet v1 router](https://hashscan.io/testnet/contract/0.0.19264), [pool](https://hashscan.io/testnet/contract/0.0.2661044), and [output token](https://hashscan.io/testnet/token/0.0.5449)
- [Hedera Mirror Node](https://testnet.mirrornode.hedera.com/api/v1/docs/) and [Hedera JSON-RPC Relay](https://github.com/hashgraph/hedera-json-rpc-relay)
- [Official eligibility](https://ethglobal.com/events/agenticmarkets/prizes/hedera)

### Funded account observation
The test treasury received 10 test HBAR. The owner associated test USDC. The [setup evidence](evidence/account-setup.json) distinguishes this real administrative transaction from a DeFi action. In its [first funded decision](evidence/funded-hold.json), the model chose hold. No token balance or transaction receipt should be attributed to an unexecuted proposal.

For an inventory mandate, set ANGBAO_RESERVE_ACCOUNT and ANGBAO_RESERVE_TARGET_USDC (a positive fractional quantity of the test token). Angbao reads the associated token balance, calculates the protected resulting reserve for hold, half and full, and includes the shortfall and surplus for each alternative in the model context. Before signing, it rechecks account identity, unchanged token balance and outstanding need. [Funded inventory result](evidence/inventory-target-hold.json) records the model's hold against the supplied alternatives. A feasible swap is not evidence that the model selected it.

### Does the model follow the reserve mandate?

Four synthetic cases hold the order sizes constant and vary the opening reserve or permitted quote cost. The stated mandate selects the least input that reaches the target within the cost ceiling, otherwise hold. The reference actions, fixed before inference, are hold, half, full and hold. [Observed results](evidence/inventory-evaluation.json) show that the local 0.5B model chose hold four times. It met the reference in two cases. This is a small diagnostic for this one mandate and model. It does not estimate general trading accuracy. The displayed reason for an action is a fixed UI explanation.

A [trial prompt](evidence/inventory-prompt-trial.patch) that explicitly labeled target and cost feasibility produced [four half-size choices](evidence/inventory-prompt-trial.json), meeting one reference. That trial was rejected. Neither evaluation loads credentials, signs anything or queries a trading venue. Reproduce the baseline from this directory with a running local llama.cpp server:

```sh
ANGBAO_LLAMA_MODEL=Qwen2.5-0.5B-Instruct-Q4_K_M node evaluate-inventory.mjs
```

The evidence supports supervised decision review. These results do not establish that the model should receive independent capital authority or that it executed a swap.

### Separate rule-based reserve planner

When the operator explicitly selects `ANGBAO_DECISION_METHOD=reserve-planner`, the treasury uses a fixed reserve policy. It compares hold, half and full, checks the route, expiry, cost and size limits, and selects the smallest permitted purchase that reaches the protected reserve target. It holds when the target is already met or cannot be reached. This method does not call a language model or change its earlier decision.

The [read-only preview](evidence/planner-preview.json) shows the planner's decision for the funded treasury. Run `cli.mjs decide` with the reserve account and target configured to reproduce with fresh quotes. The separate execute command requires explicit operator authorization to use this decision method. Attribute any resulting transaction to the rule-based planner.

### Settled owner-authorized planner run

The [reconciled receipt](evidence/planner-settlement.json) records the separate deterministic planner run. It spent 0.01 test HBAR, received 0.023821 test USDC, and paid 0.25184775 test HBAR in network fees. The treasury's target was 0.015 test USDC. HashScan and mirror-node URLs are included in the record. The earlier model decision remains a hold with no model-selected transaction.

### Bounded model-led reserve run

The operator reads the reserve of the SaucerSwap test pool token (0.0.5449) in account 0.0.11759455. The authorized target for this run is 0.035 token units, with a maximum input of 0.01 test HBAR, quoted impact of 50 bps and a maximum network fee of 4 test HBAR. The Circle-listed test USDC adapter uses a different token. These balances are separate.

Use the official Qwen3-8B-Q4_K_M GGUF from Qwen/Qwen3-8B-GGUF with local llama.cpp on loopback port 18994, the model alias Qwen3-8B-Q4_K_M and a context window of at least 4096. Model weights SHA-256 is d98cdcbd03e17ce47681435b5150e34c1417f50b5c0019dd560e4882c5745785. Run the offline quality check from the repository root with `node integrations/hedera/evaluate-reserve-agent.mjs`. It exercises hold, half and full decisions, including targets that cannot be met and fees beyond the cap. Passing those fixtures would establish behavior on those cases only.

In the live path the risk layer reads both quotes, protected reserves, remaining shortfalls, price impact and fee estimates. An offered purchase must reach the target at its protected minimum and stay below both cost ceilings. The model sees current inventory, target, hold and all permitted purchases with their sizes, proceeds, fees and impact. The evidence preserves all evaluated alternatives separately from the exact messages supplied to the model. Its raw response selects the action. The independent policy can veto a bad recommendation but cannot replace it. The local signer checks the account, outstanding need, protected output, parameter limits, available balance and maximum fee. The one-use attempt marker is created before inference. A hold or veto sends nothing. Reconcile any uncertain broadcast by hash, never by sending it again. Private keys stay out of the browser, hosted functions and model prompt.

The bounded run completed once. The model chose half from hold, half and full. The [raw decision](evidence/ai-reserve-decision.json) preserves the exact messages and output. The [evaluation](evidence/reserve-model-evaluation.json) records all 12 development cases and earlier failures. To independently check the action against public ledger data without a key or a new transaction, run the following from the repository root.

```sh
node integrations/hedera/verify-reserve.mjs integrations/hedera/evidence/ai-reserve-decision.json
```

The separate historical planner swap remains a deterministic action. Neither testnet event proves positive financial returns. The new run's network fee exceeded its input.

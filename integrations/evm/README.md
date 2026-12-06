# Secondary execution and governance on Base Sepolia

The primary Angbao portfolio decision takes place on Hedera. This separate Base Sepolia workspace asks two distinct questions. Which eligible Uniswap v3 pool offers the strongest output for an exact WETH amount? Which actor may add a test asset to the governed treasury’s transfer allowlist? Neither the quote nor the Base account controls a Hedera transaction.

## Uniswap execution intelligence

The Vercel function `GET /api/uniswap-quote?amount=0.001` calls the official Base Sepolia QuoterV2. It simulates the same WETH to Circle test USDC exact input across the 0.01%, 0.05%, 0.30% and 1.00% fee tiers at one block height. It removes failed reads and ranks the remaining pools by quoted output after estimated L2 execution gas, valued at each quote’s implied conversion. The quoted pool fee already affects the output. A 50-basis-point output floor, block, observation time and 30-second expiry accompany the results. L1 data fees, approval gas and realized fills are excluded. A quote cannot settle funds. Swaps are deliberately absent from the HTTP interface.

- Amounts range from 0.000001 to 0.1 WETH inclusive. The endpoint accepts no token addresses, chain IDs, arbitrary calldata or recipient input.
- Uses no Trading API key. An optional server-side `BASE_SEPOLIA_RPC_URL` supports an alternative reliable RPC. The default is Base’s public testnet RPC. API responses use test USDC units, which do not represent USD value.
- The archived quote in [evidence/uniswap-quote.json](./evidence/uniswap-quote.json) came from public testnet RPC calls. To refresh, call the endpoint. Quotes are not receipts. An invalid network, old block or missing usable quote yields an unavailable result.
- Technical sources: [Uniswap v3 deployments on Base](https://developers.uniswap.org/docs/protocols/v3/deployments/v3-base-deployments), [IQuoterV2](https://github.com/Uniswap/v3-periphery/blob/main/contracts/interfaces/IQuoterV2.sol), [Circle USDC deployment directory](https://developers.circle.com/stablecoins/usdc-contract-addresses).

## ParticleCS governed treasury

The CLI uses the official Bloxchain TypeScript SDK 2.0.2 and contracts 2.0.0, pinned from the public registry. It verifies the BasicFactory implementation directly against the distributed address catalog before deploying a deterministic BasicAccount. The four independent addresses serve as owner, broadcaster, researcher and recovery. Distinct addresses prove separate keys and on-chain roles; they do not establish that four independent people control them.

An owner signs one EIP-712 policy change to allow Base Sepolia test USDC as an ERC-20 transfer target. The research actor attempts to relay the exact signed call, which must fail with `NoPermission(researcher)`. The designated broadcaster then relays the identical call. The CLI requires a successful outer receipt, an inner COMPLETED outcome, and an actual allowlist membership change. No tokens are transferred. The account retains its 86,400-second direct-approval timelock. The owner-signed plus broadcaster-authorized path is a documented protocol operation. Nothing shortens the timelock.

### Inspect and rehearse

Requires Node 22 or newer. From this directory:

```sh
npm ci
npm test
npm run inspect
```

For a private rehearsal, start Foundry Anvil against the official Base Sepolia deployment. Use a periodic block interval so receipt polling progresses. In another terminal run the rehearsal:

```sh
anvil --fork-url https://sepolia.base.org --block-time 2 --port 18546
npm run fork
```

Fork mode requires a loopback Anvil node, creates ephemeral keys in memory and funds those keys only on the local fork. Its hashes must never be supplied to the app or submitted as public explorer evidence.

### Public testnet proof

Use a fresh team-controlled owner wallet and fresh researcher and broadcaster wallets. Top up these three with Base Sepolia test ETH from a faucet. Keep all signing keys on the operator machine, outside hosted environments, Git, issue threads and chat. Inject `BLOX_OWNER_KEY`, `BLOX_BROADCASTER_KEY`, and `BLOX_RESEARCH_KEY` from a local secret manager; provide only a public address for `BLOX_RECOVERY_ADDRESS`. Use a secure HTTPS Base Sepolia RPC or the default. The broadcast command will use **test ETH for one account deployment and two policy transactions, including the deliberately rejected one**.

```sh
ANGBAO_TESTNET_BROADCAST=YES npm run proof
```

The CLI pins chain 84532, checks the official catalog, enforces distinct roles and bounds gas. No mainnet mode is implemented. It verifies the research actor’s exact rejection via a preflight call before spending that actor’s test gas. On retry it reuses the same official deterministic account and verifies its owner, recovery and broadcaster. It stops rather than repeating an already-completed policy change. Save the public transaction hashes printed as each operation is submitted. Local and public RPC availability, test gas and mint gas limits remain prerequisites.

The app defaults to the public identifiers in the [recorded demonstration](evidence/base-sepolia-governance.json). To verify a different run, set only the public `BLOX_ACCOUNT_ADDRESS`, `BLOX_ALLOWED_TX` and `BLOX_DENIED_TX` in Vercel. `GET /api/bloxchain-status` independently reads the canonical public Base Sepolia RPC. It checks factory lineage, distinct senders, matching calls, the previous-block authorization rejection, the inner COMPLETED event and the asset’s transition onto the allowlist. Before these checks pass the endpoint reports only catalog status. If historical RPC reads fail, evidence remains unverified. It does not trust an operator assertion or use local-fork data.

Technical sources: [official Bloxchain catalog](https://github.com/PracticalParticle/Bloxchain-Protocol/blob/main/official-deployed-addresses.json), [SDK](https://www.npmjs.com/package/@bloxchain/sdk), [guard policy examples](https://github.com/PracticalParticle/Bloxchain-Protocol/blob/main/scripts/sanity-sdk/guard-controller/whitelist-tests.ts).

## Track decision and feedback

The direct Uniswap protocol integration supplies a comparable route decision with four fee tiers in an actual testnet pool market. ENS would require a genuine resolving agent name and a working discoverable service. That is a different workflow, so this implementation retains Uniswap. No ENS prize claim is made.

For Uniswap, link the Vercel function and its comparison logic in the public README, publish integration feedback in the root FEEDBACK.md, and submit the [Uniswap developer form](https://developers.uniswap.org/hackathon-feedback). QuoterV2’s pool-specific failures need explicit UI treatment; its gas figure should not be presented as all-in settlement cost. For Bloxchain the separate inner-operation status and network-specific mint gas are important even after an outer transaction succeeds. Complete the [Bloxchain builder form](https://forms.gle/DKkTisEkeEeh7nay7) only with verified public evidence, add the account and both explorer receipts, demonstrate both actions in the narrated video and record form completion in the submission. [Official ETHGlobal prize criteria](https://ethglobal.com/events/agenticmarkets/prizes).

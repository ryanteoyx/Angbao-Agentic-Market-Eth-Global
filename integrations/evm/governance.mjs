// Local operator CLI. The hosted UI never receives a signing key.
import {createPublicClient,createWalletClient,http,isAddress,encodeFunctionData,keccak256,toBytes,toFunctionSelector} from 'viem';
import {privateKeyToAccount,generatePrivateKey} from 'viem/accounts';
import {baseSepolia} from 'viem/chains';
import {BasicFactory,GuardController,resolveOfficialNetwork,getOfficialBasicMint,basicFactorySendGasLimit,MetaTransactionSigner,GUARD_CONTROLLER_FUNCTION_SELECTORS as SEL,GuardConfigActionType,TxAction,metaTxDeadlineFor,encodeAddTargetToWhitelist,guardConfigBatchExecutionParams,assertInnerSuccess} from '@bloxchain/sdk';
import {basicAccountAbi} from '@bloxchain/sdk/abi';
import registry from '@bloxchain/contracts/official-deployed-addresses.json' with {type:'json'};
import {USDC} from '../../api/uniswap-quote.mjs';
import {pathToFileURL} from 'node:url';
export const NETWORK=resolveOfficialNetwork(registry,84532);
export const MINT=getOfficialBasicMint(NETWORK);
const TX_GAS=1500000n, DENIED_GAS=250000n;
export function distinctActors(...addresses) {
 if(addresses.length!==4 || addresses.some(a=>!isAddress(a)||/^0x0{40}$/i.test(a)) || new Set(addresses.map(x=>x.toLowerCase())).size!==addresses.length)
   throw Error('Owner, broadcaster, researcher and recovery must be four distinct, nonzero addresses.');
}
export async function execute(mode, env=process.env) {
 if (!['inspect','fork-rehearsal','testnet-proof'].includes(mode)) throw Error('Use inspect, fork-rehearsal, or testnet-proof.');
 const fork=mode==='fork-rehearsal', url=env.BASE_SEPOLIA_RPC_URL || (fork?'http://127.0.0.1:18546':'https://sepolia.base.org');
 const local=['localhost','127.0.0.1','[::1]'].includes(new URL(url).hostname);
 if (fork && !local || mode==='testnet-proof' && (local||new URL(url).protocol!=='https:')) throw Error('Fork rehearsal needs a loopback RPC; public proof needs remote HTTPS.');
 const transport=http(url,{timeout:20000,retryCount:1}), shared={chain:baseSepolia,transport}, client=createPublicClient(shared);
 if ((await client.getChainId())!==84532) throw Error('Wrong chain. Only Base Sepolia is supported.');
 const sdkFactory=(wallet)=>new BasicFactory(client,wallet,MINT.factory,baseSepolia,basicFactorySendGasLimit(NETWORK));
 if ((await sdkFactory().implementation()).toLowerCase()!==MINT.implementation.toLowerCase()) throw Error('The live factory implementation does not match the official catalog.');
 const out={mode,network:'Base Sepolia',chainId:84532,factory:MINT.factory,implementation:MINT.implementation,asset:USDC};
 if(mode==='inspect') return out;
 if(!fork && env.ANGBAO_TESTNET_BROADCAST!=='YES') throw Error('Set ANGBAO_TESTNET_BROADCAST=YES only after reviewing the exact operations and Base Sepolia gas requirements.');
 if(fork && !(await client.request({method:'web3_clientVersion'})).toLowerCase().includes('anvil')) throw Error('The local fork must be Anvil.');
 const keys=fork?[generatePrivateKey(),generatePrivateKey(),generatePrivateKey()]:[env.BLOX_OWNER_KEY,env.BLOX_BROADCASTER_KEY,env.BLOX_RESEARCH_KEY];
 if(keys.some(k=>!/^0x[0-9a-fA-F]{64}$/.test(k||'')))throw Error('Missing local disposable testnet signer keys.');
 const wallets=keys.map(privateKeyToAccount).map(account=>createWalletClient({...shared,account}));
 const [owner,broadcaster,researcher]=wallets.map(w=>w.account.address);
 const recovery=fork?privateKeyToAccount(generatePrivateKey()).address:env.BLOX_RECOVERY_ADDRESS;
 distinctActors(owner,broadcaster,researcher,recovery);
 if(fork) for(const w of [owner,broadcaster,researcher]) await client.request({method:'anvil_setBalance',params:[w,'0xDE0B6B3A7640000']});
 const gasPrice=await client.getGasPrice(); // local upper bound, not an unlimited signer
 if(!fork && gasPrice>1000000000n)throw Error('Current gas exceeds the 1 gwei test budget.');
 const cap=gasPrice*2n+1000000n, priority=cap<1000000n?cap:1000000n;
 for(const [w,gas] of [[owner,basicFactorySendGasLimit(NETWORK)],[broadcaster,TX_GAS],[researcher,DENIED_GAS]]) {
   if(await client.getBalance({address:w})<gas*cap+10000000000000n)throw Error('Fund all three disposable Base Sepolia gas wallets or use the local fork rehearsal.');
 }
 const factory=sdkFactory(wallets[0]);
 const account=await factory.predictClone({deployer:owner,initialOwner:owner,index:0n});
 let mintHash=null;
 if(!await factory.isClone(account)){
   const mint=await factory.cloneBloxDeterministic({initialOwner:owner,broadcaster,recovery,timeLockPeriodSec:86400n,index:0n},{from:owner,gasPrice:cap.toString()});
   mintHash=mint.hash;
   console.error('Governed account mint submitted:',mintHash);
   const r=await mint.wait();
   if(r.status!=='success'||factory.cloneAddressFromReceipt(r)?.toLowerCase()!==account.toLowerCase()||!await factory.isClone(account))throw Error('Official account deployment could not be verified.');
 } else {console.error('Resuming deterministic account:',account);}
 const readGuard=new GuardController(client,wallets[0],account,baseSepolia,owner);
 const read=(functionName)=>client.readContract({address:account,abi:basicAccountAbi,functionName,account:owner});
 const [actualOwner,actualRecovery,actualBroadcasters]=await Promise.all([read('owner'),read('getRecovery'),read('getBroadcasters')]);
 if(actualOwner.toLowerCase()!==owner.toLowerCase()||actualRecovery.toLowerCase()!==recovery.toLowerCase()||!actualBroadcasters.some(x=>x.toLowerCase()===broadcaster.toLowerCase()))throw Error('Existing account roles do not match the requested demonstration.');
 if((await readGuard.getFunctionWhitelistTargets('0xa9059cbb',owner)).some(x=>x.toLowerCase()===USDC.toLowerCase()))throw Error('USDC is already allowed. Reuse the successful receipt from the previous run; nothing resent.');
 const selector='0xa9059cbb', def=NETWORK.contracts.GuardControllerDefinitions.address;
 const action={actionType:GuardConfigActionType.ADD_TARGET_TO_WHITELIST,data:await encodeAddTargetToWhitelist(client,def,selector,USDC)};
 const executionParams=await guardConfigBatchExecutionParams(client,def,[action]);
 const params=await readGuard.createMetaTxParams(account,SEL.GUARD_CONFIG_BATCH_META_SELECTOR,TxAction.SIGN_META_REQUEST_AND_APPROVE,await metaTxDeadlineFor(client,300),0n,owner);
 const signer=new MetaTransactionSigner(client,wallets[0],account,baseSepolia);
 const unsigned=await signer.createUnsignedMetaTransactionForNew({requester:owner,target:account,value:0n,gasLimit:1000000n,operationType:keccak256(toBytes('CONTROLLER_CONFIG_BATCH')),executionSelector:SEL.GUARD_CONFIG_BATCH_EXECUTE_SELECTOR,executionParams},params);
 const signed=await signer.signMetaTransactionWithWallet(unsigned);
 const data=encodeFunctionData({abi:basicAccountAbi,functionName:'guardConfigBatchRequestAndApprove',args:[signed]});
 const operation={to:account,data,value:0n,maxFeePerGas:cap,maxPriorityFeePerGas:priority};
 // Confirm the exact role denial before broadcasting a deliberately rejected demonstration transaction.
 let revert;
 try {await client.call({account:researcher,...operation,gas:DENIED_GAS});}
 catch(e) {const chain=[];for(let c=e;c;c=c.cause)chain.push(c); revert=chain.map(c=>c.data?.data??c.data).find(v=>typeof v==='string'&&v.startsWith('0x')); }
 const expected=toFunctionSelector('NoPermission(address)')+researcher.slice(2).toLowerCase().padStart(64,'0');
 if(revert?.toLowerCase()!==expected)throw Error('Preflight did not confirm NoPermission for the exact research actor. No demonstration transactions released.');
 const released=await client.call({account:broadcaster,...operation,gas:TX_GAS});
 if(!released.data)throw Error('Authorized policy change could not be simulated.');
 const denied=await wallets[2].sendTransaction({...operation,gas:DENIED_GAS});
 console.error('Researcher attempt submitted:',denied);
 const d=await client.waitForTransactionReceipt({hash:denied});
 if(d.status!=='reverted')throw Error('Researcher attempt was not rejected.');
 const allowed=await wallets[1].sendTransaction({...operation,gas:TX_GAS});
 console.error('Broadcaster operation submitted:',allowed);
 const a=await client.waitForTransactionReceipt({hash:allowed});
 if(a.status!=='success'||!assertInnerSuccess(a,{address:account,failOnCancelled:true}).some(o=>o.statusName==='COMPLETED'))throw Error('Inner governance operation did not complete.');
 if(!(await readGuard.getFunctionWhitelistTargets(selector,owner)).map(x=>x.toLowerCase()).includes(USDC.toLowerCase()))throw Error('Policy postcondition failed.');
 return {...out,account,owner,broadcaster,researcher,recovery,operation:'Add Base Sepolia test USDC to the ERC20-transfer token allowlist',mint:mintHash,allowed,denied,denial:'NoPermission(researcher)',innerStatus:'COMPLETED',allowlistConfirmed:true,
  evidence:fork?'local fork only; never submit as public explorer proof':'public testnet transactions'};
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
 try {console.log(JSON.stringify(await execute(process.argv[2]||'inspect'),null,2));}
 catch(e) {console.error(e.shortMessage||e.message);process.exitCode=1;}
}

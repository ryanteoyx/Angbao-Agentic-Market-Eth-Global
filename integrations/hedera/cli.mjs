import {mkdir,readFile,writeFile,open} from 'node:fs/promises';
import path from 'node:path';
import {estimateFee} from './fee.mjs';
import {reserveAgent} from './reserve-agent.mjs';
import {planReserve,reserveObjective} from './planner.mjs';
import{currentReserve,alternatives}from'./reserve.mjs';
import {getHederaQuote,parseHbar,units,address,CHAIN_ID,RPC,ROUTER_ID,WRAPPED_ID,USDC_ID,MIRROR} from './read.mjs';
import {checkPolicy,nextQuoteOK,recommend} from './policy.mjs';
const [command='quote', amount='0.01', ...rest]=process.argv.slice(2);
const now=()=>new Date().toISOString();
function emit(x){console.log(JSON.stringify(x,null,2));}
async function main(){
  if(command==='quote'){emit(await getHederaQuote(amount));return;}
  if(command==='reconcile'){
    if(!/^0x[a-fA-F0-9]{64}$/.test(amount))throw Error('Supply the Ethereum-style transaction hash');
    const r=await fetch(MIRROR+'/contracts/results/'+amount,{signal:AbortSignal.timeout(10000)});
    if(r.status===404){emit({status:'not indexed or not submitted',hash:amount});return;}
    if(!r.ok)throw Error('Mirror node unavailable');
    const x=await r.json();emit({network:'Hedera testnet',hash:amount,result:x.result,contractId:x.contract_id,timestamp:x.timestamp,transactionIndex:x.transaction_index,explorer:'https://hashscan.io/testnet/transaction/'+amount});return;
  }
  if(!['decide','execute'].includes(command))throw Error('Use quote, decide, execute or reconcile');
  const size=parseHbar(amount);
  if(size>100000000n||size<2000n)throw Error('Choose a testnet maximum size from 0.00002 to 1 HBAR');
  const impact=Number(process.env.ANGBAO_MAX_IMPACT_BPS ?? '50');
  if(!Number.isInteger(impact)||impact<0||impact>100)throw Error('Cost ceiling must be an integer from 0 to 100 bps');
  const planner=process.env.ANGBAO_DECISION_METHOD==='reserve-planner';
  const reserveAI=process.env.ANGBAO_DECISION_METHOD==='reserve-ai';
  const objective=(planner||reserveAI)?reserveObjective:process.env.ANGBAO_OBJECTIVE || 'Reduce the residual HBAR inventory to test USDC within the authorized size and cost ceiling; evaluate whether half-size or hold is preferable.';
  const [full, half]=await Promise.all([getHederaQuote(amount),getHederaQuote(units(size/2n,8))]);
  const reserve=process.env.ANGBAO_RESERVE_TARGET_USDC ? await currentReserve(process.env.ANGBAO_RESERVE_ACCOUNT||'',process.env.ANGBAO_RESERVE_TARGET_USDC):null;
  const inventory=reserve?{...reserve,targetTestUsdc:units(reserve.targetRaw,6),currentTestUsdc:units(reserve.balanceRaw,6),choices:alternatives(reserve,{full,half})}:null;
  if(reserveAI){
    if(amount!=='0.01'||reserve?.targetRaw!=='35000'||reserve.account!=='0.0.11759455'||impact!==50)throw Error('AI reserve run outside the bounded test mandate.');
    await Promise.all(inventory.choices.map(async row=>{row.estimatedFeeHbar=row.action==='hold'?'0':(await estimateFee(row.action==='full'?full:half)).feeHbar;}));
  }
  if(reserveAI && command==='execute'){
    if(rest[0]!=='--confirm-testnet'||rest[1]!=='ai-reserve-035-001'||rest.length!==2)throw Error('Use the authorized AI decision ID.');
    const dir=path.resolve(process.env.ANGBAO_RUN_DIR||'.angbao-runs');await mkdir(dir,{recursive:true,mode:0o700});
    const ticket=await open(path.join(dir,rest[1]+'.attempt'),'wx',0o600);
    try{await ticket.writeFile(JSON.stringify({account:reserve.account,target:reserve.targetRaw,at:now()}));await ticket.sync()}finally{await ticket.close()}
  }
  const decision=planner?planReserve(reserve,{full,half},amount,impact):reserveAI?await reserveAgent(inventory,impact):await recommend({objective,quotes:{full,half,costCeilingBps:impact,inventory}});
  const evidence={version:1,network:'Hedera testnet',createdAt:now(),objective,...(inventory?{inventory}:{}),authorizedHbar:amount,impactLimitBps:impact,...(planner?{planner:decision}:{ai:decision}),quotes:{full,half}};
  if(reserveAI && decision.action!=='hold' && decision.action!==planReserve(reserve,{full,half},amount,impact).action){emit({...evidence,status:'vetoed',reason:'AI-selected size failed the owner mandate. No substitution or transaction.'});return;}
  if(reserveAI&&decision.action!=='hold'&&Number(inventory.choices.find(x=>x.action===decision.action).estimatedFeeHbar)>4){emit({...evidence,status:'vetoed',reason:'Fee observation exceeds the cap. No substitution or transaction.'});return;}
  if(decision.action==='hold'){emit({...evidence,status:'held',reason:decision.reason});return;}
  const q=decision.action==='full'?full:half, mandate={size:decision.action,maxHbar:amount,impactLimitBps:impact};
  checkPolicy(q,mandate);
  if(command==='decide'){emit({...evidence,status:'recommended_only'});return;}
  if(rest[0]!=='--confirm-testnet'||!/^[a-zA-Z0-9_-]{1,64}$/.test(rest[1]??'')||rest.length!==2)throw Error('Execution requires --confirm-testnet and a unique decision ID');
  if(!process.env.HEDERA_TESTNET_ECDSA_KEY)throw Error('A dedicated funded testnet ECDSA key is required');
  const {buildEnvelope}=await import('./envelope.mjs');
  const {JsonRpcProvider,Wallet,Transaction,keccak256}=await import('ethers');
  const provider=new JsonRpcProvider(RPC);
  try{
    if((await provider.getNetwork()).chainId!==BigInt(CHAIN_ID))throw Error('Wrong network');
    const signer=new Wallet(process.env.HEDERA_TESTNET_ECDSA_KEY,provider);
    const owner=signer.address;
    const accountRes=await fetch(MIRROR+'/accounts/'+owner,{signal:AbortSignal.timeout(9000)});
    if(!accountRes.ok)throw Error('Dedicated ECDSA account missing from testnet');
    const account=await accountRes.json();
    if(reserve && (account.account!==reserve.account || (await currentReserve(reserve.account,process.env.ANGBAO_RESERVE_TARGET_USDC)).balanceRaw!==reserve.balanceRaw || BigInt(reserve.balanceRaw)>=BigInt(reserve.targetRaw)))throw Error('Reserve account, balance or outstanding need changed. Obtain a fresh decision.');
    const tokenRes=await fetch(MIRROR+'/accounts/'+account.account+'/tokens?token.id='+USDC_ID,{signal:AbortSignal.timeout(9000)});
    if(!tokenRes.ok||!(await tokenRes.json()).tokens?.some(t=>t.token_id===USDC_ID))throw Error('Associate the test USDC 0.0.5449 token with the operator account first');
    const fresh=await getHederaQuote(q.amountHbar);checkPolicy(fresh,mandate);nextQuoteOK(q,fresh);
    if(reserveAI && BigInt(reserve.balanceRaw)+BigInt(fresh.minUsdcRaw)<BigInt(reserve.targetRaw))throw Error('Fresh protected output no longer meets the target.');
    const tx=buildEnvelope(fresh,mandate,owner);
    // EVM RPC uses 18 decimals for native HBAR; router quotes use 8-decimal tinybars.
    const estimate=await provider.estimateGas({...tx,from:owner});tx.gasLimit=estimate*12n/10n;
    tx.gasPrice=(await provider.getFeeData()).gasPrice;
    if(!tx.gasPrice || tx.gasPrice*tx.gasLimit>4000000000000000000n)throw Error('Maximum network fee exceeds 4 test HBAR');
    if((await provider.getBalance(owner))<tx.value+tx.gasPrice*tx.gasLimit)throw Error('Insufficient test HBAR for amount and max fee');
    tx.nonce=await provider.getTransactionCount(owner,'pending');checkPolicy(fresh,mandate);
    const signed=await signer.signTransaction(tx), hash=keccak256(signed);
    if(Transaction.from(signed).chainId!==296n)throw Error('Signed envelope chain mismatch');
    const dir=path.resolve(process.env.ANGBAO_RUN_DIR||'.angbao-runs');await mkdir(dir,{recursive:true,mode:0o700});
    const file=path.join(dir,rest[1]+'.json');
    const record={...evidence,decisionId:rest[1],selectedQuote:fresh,account:account.account,recipient:owner,status:'prepared',hash,explorer:'https://hashscan.io/testnet/transaction/'+hash};
    let lock;
    try{lock=await open(file,'wx',0o600);}catch(e){if(e.code==='EEXIST')throw Error('Decision ID already recorded. Reconcile existing hash instead of resubmitting.');throw e;}
    try{await lock.writeFile(JSON.stringify(record,null,2));await lock.sync();}finally{await lock.close();}
    const save=async fields=>{Object.assign(record,fields);await writeFile(file,JSON.stringify(record,null,2),{mode:0o600});};
    try{
      await provider.broadcastTransaction(signed);await save({status:'pending'}); 
      const receipt=await provider.waitForTransaction(hash,1,90000);
      if(!receipt)throw Error('Not yet indexed');
      await save({status:receipt.status===1?'confirmed':'failed',block:receipt.blockNumber,gasUsed:String(receipt.gasUsed),feeWei:String(receipt.fee),receiptObservedAt:now()});
      emit(record);if(receipt.status!==1)process.exitCode=2;
    }catch{
      await save({status:'unresolved',next:'Reconcile this hash; do not create another submission.'});emit(record);process.exitCode=2;
    }
  }finally{provider.destroy();}
}
main().catch(e=>{console.error(e.code==='INVALID_ARGUMENT'?'Invalid signer or transaction input.':String(e.message||'Operation failed').replace(/(?:0x)?[0-9a-fA-F]{64,}/g,'[redacted]').slice(0,240));process.exitCode=1;});

// Public evidence only. Reconcile the model-selected size with Hedera contract logs and consensus fees.
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {MIRROR,address,units} from './read.mjs';
const transfer='0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef';
export function reconcileReserve(r,m,c){
 if(r.planner||!['half','full'].includes(r.ai?.action)||JSON.parse(r.ai.rawModelResponse).action!==r.ai.action)throw Error('Independent model choice required');
 const q=r.quotes[r.ai.action],fresh=r.selectedQuote;
 if(m.result!=='SUCCESS'||m.hash!==r.hash||Number(m.chain_id)!==296||m.contract_id!==q.routerId||Number(m.block_number)!==r.block||m.to?.toLowerCase()!==address(q.routerId)||m.from?.toLowerCase()!==address(r.account)||BigInt(m.amount)!==BigInt(q.amountTinybar)||fresh.amountTinybar!==q.amountTinybar||r.status!=='confirmed')throw Error('Public contract result differs from the selected order');
 const tx=c.transactions.find(x=>x.consensus_timestamp===m.timestamp&&x.result==='SUCCESS'&&x.name==='ETHEREUMTRANSACTION');
 const fee=BigInt(tx?.charged_tx_fee??-1),input=BigInt(m.amount);
 if(fee<0n||fee>400000000n||BigInt(r.feeWei)!==fee*10000000000n||!tx.transfers.some(x=>x.account===r.account&&BigInt(x.amount)===-input-fee))throw Error('Consensus fee or treasury debit mismatch');
 const recipient=r.recipient.toLowerCase().slice(2);
 const credits=m.logs.filter(l=>l.address.toLowerCase()===address(r.inventory.token)&&l.topics[0]===transfer&&l.topics[2]?.slice(-40).toLowerCase()===recipient);
 if(credits.length!==1)throw Error('Expected one token credit to the treasury');
 const output=BigInt(credits[0].data),after=BigInt(r.inventory.balanceRaw)+output;
 if(output<BigInt(fresh.minUsdcRaw)||after<BigInt(r.inventory.targetRaw))throw Error('Output does not satisfy the observed mandate');
 return {inputHbar:units(input,8),outputTestUsdc:units(output,6),networkFeeHbar:units(fee,8),totalDebitHbar:units(input+fee,8),reserveAfterCredit:units(after,6),transactionId:tx.transaction_id,consensusTimestamp:m.timestamp,result:m.result,mirror:MIRROR+'/contracts/results/'+r.hash};
}
export async function verifyReserve(r){const read=async u=>{const x=await fetch(u,{signal:AbortSignal.timeout(15000)});if(!x.ok)throw Error('Mirror data unavailable '+x.status);return x.json()};const m=await read(MIRROR+'/contracts/results/'+r.hash);const c=await read(MIRROR+'/transactions?timestamp='+m.timestamp);return reconcileReserve(r,m,c)}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){const r=JSON.parse(await readFile(process.argv[2],'utf8'));console.log(JSON.stringify({...r,settlement:await verifyReserve(r)},null,2))}

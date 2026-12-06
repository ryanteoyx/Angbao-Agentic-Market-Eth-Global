// Estimate only. Fixed route and treasury, no wallet credentials or signing.
import {rpc,units,address,parseHbar,ROUTER_ID,WRAPPED_ID,USDC_ID,CHAIN_ID} from './read.mjs';
export const treasury='0x744773c1892d18944394515bf696f3ef60e8f79a';
const word=n=>BigInt(n).toString(16).padStart(64,'0');
export async function estimateFee(q,call=rpc,now=Date.now()){
 const deadline=Date.parse(q.expiresAt);
 if(q.chainId!==CHAIN_ID || q.routerId!==ROUTER_ID || q.outputId!==USDC_ID || q.inputId!==WRAPPED_ID || !Number.isFinite(deadline)||deadline<=now||BigInt(q.minUsdcRaw)<=0n)throw Error('Invalid or expired quote');
 const input=parseHbar(q.amountHbar)*10000000000n;
 const data='0x7ff36ab5'+[q.minUsdcRaw,128,treasury,Math.floor(deadline/1000),2,address(WRAPPED_ID),address(USDC_ID)].map(word).join('');
 const [gas,price]=await Promise.all([call('eth_estimateGas',[{from:treasury,to:address(ROUTER_ID),value:'0x'+input.toString(16),data}]),call('eth_gasPrice',[])]);
 const fee=BigInt(gas)*BigInt(price);if(fee<=0n)throw Error('No fee estimate');
 return {account:'0.0.11759455',gas:String(BigInt(gas)),gasPriceWei:String(BigInt(price)),feeHbar:units(fee,18),totalDebitHbar:units(input+fee,18),feeToInputRatio:units(fee*100n/input,2),observedAt:new Date(now).toISOString(),status:'estimated'};
}

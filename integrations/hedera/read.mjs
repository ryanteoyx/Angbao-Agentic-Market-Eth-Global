// Public, read-only Hedera testnet adapter. No signer or private environment is read here.
export const CHAIN_ID = 296;
export const RPC = 'https://testnet.hashio.io/api';
export const ROUTER_ID = '0.0.19264', WRAPPED_ID = '0.0.15058', USDC_ID = '0.0.5449';
export const POOL_ID = '0.0.2661044';
export const MIRROR = 'https://testnet.mirrornode.hedera.com/api/v1';
export const address = id => '0x' + BigInt(id.split('.')[2]).toString(16).padStart(40, '0');
const word = n => BigInt(n).toString(16).padStart(64, '0');
const words = hex => {
  if (!/^0x(?:[0-9a-fA-F]{64})+$/.test(hex ?? '')) throw new Error('Invalid contract result');
  return hex.slice(2).match(/.{64}/g).map(w => BigInt('0x'+w));
};
export function parseHbar(amount) {
  if (typeof amount !== 'string' || !/^\d{1,4}(\.\d{1,8})?$/.test(amount)) throw new Error('HBAR amount must be a positive decimal string with at most 8 fractional digits');
  const [i, f=''] = amount.split('.');
  const tiny = BigInt(i)*100000000n + BigInt(f.padEnd(8,'0'));
  if (tiny <= 0n || tiny > 1000n*100000000n) throw new Error('Quote size must be >0 and at most 1000 test HBAR');
  return tiny;
}
export const units = (v,d) => {
  const s = BigInt(v).toString().padStart(d+1,'0'); return s.slice(0,-d)+'.'+s.slice(-d);
};
export async function rpc(method,params,fetcher=fetch) {
  const res = await fetcher(RPC,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params}),signal:AbortSignal.timeout(9000),cache:'no-store'});
  if(!res.ok) throw new Error('Hedera testnet RPC unavailable ('+res.status+')');
  const body=await res.json(); if(body.error || body.result == null) throw new Error('Hedera testnet rejected '+method);
  return body.result;
}
export async function getHederaQuote(amountHbar='0.01',fetcher=fetch) {
  const tiny=parseHbar(amountHbar), exec=(m,p)=>rpc(m,p,fetcher);
  const [chain,block] = await Promise.all([exec('eth_chainId',[]), exec('eth_blockNumber',[])]);
  if(Number(chain)!==CHAIN_ID) throw new Error('Wrong network. Expected Hedera testnet 296.');
  const ethCall=(to,data)=>exec('eth_call',[{to,data},block]).then(words);
  // getAmountsOut(uint256,address[]) with two fixed route entries.
  const pathData = '0xd06ca61f'+word(tiny)+word(64)+word(2)+word(address(WRAPPED_ID))+word(address(USDC_ID));
  const [quote, reserves, first, second, header] = await Promise.all([
    ethCall(address(ROUTER_ID),pathData),
    ethCall(address(POOL_ID),'0x0902f1ac'),ethCall(address(POOL_ID),'0x0dfe1681'),ethCall(address(POOL_ID),'0xd21220a7'),
    exec('eth_getBlockByNumber',[block,false])]);
  const observed = Number(BigInt(header.timestamp))*1000, clock=Date.now();
  if (!Number.isSafeInteger(observed) || observed>clock+15000 || clock-observed>60000) throw new Error('Hedera testnet snapshot is stale');
  const wrapped = BigInt(address(WRAPPED_ID)), usdc = BigInt(address(USDC_ID));
  if(!((first[0]===wrapped && second[0]===usdc)||(first[0]===usdc && second[0]===wrapped))) throw new Error('Pool pair does not match the approved route');
  if(quote.length!==4||quote[0]!==32n||quote[1]!==2n||quote[2]!==tiny||quote[3]<=0n) throw new Error('Router returned no executable quote');
  const [x,y]=first[0]===wrapped ? reserves : [reserves[1],reserves[0]];
  if (!x || !y) throw new Error('Pool has no liquidity');
  const out=quote[3], min=out*9950n/10000n;
  if(min<=0n) throw new Error('Amount too small');
  const bps=Number((10000n*(tiny*y-out*x))/(tiny*y));
  return {venue:'SaucerSwap V1',network:'Hedera testnet',chainId:CHAIN_ID,block:Number(block),observedAt:new Date(observed).toISOString(),expiresAt:new Date(observed+60000).toISOString(),
    amountHbar,amountTinybar:String(tiny),expectedUsdc:units(out,6),minUsdc:units(min,6),minUsdcRaw:String(min),slippageLimitBps:50,
    priceImpactBps:bps,priceImpactDefinition:'Quoted loss relative to reserve mid-price, including AMM fees; rounded toward zero',
    availableHbar:units(x,8),availableUsdc:units(y,6),inputId:WRAPPED_ID,outputId:USDC_ID,routerId:ROUTER_ID,poolId:POOL_ID,
    routerUrl:'https://hashscan.io/testnet/contract/'+ROUTER_ID,poolUrl:'https://hashscan.io/testnet/contract/'+POOL_ID};
}

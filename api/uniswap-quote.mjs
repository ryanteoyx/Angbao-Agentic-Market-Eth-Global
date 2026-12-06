// Official Uniswap v3 QuoterV2 on Base Sepolia. Read-only. No recipients, approvals or signing.
export const CHAIN = 84532;
export const QUOTER = '0xC5290058841028F1614F3A6F0F5816cAd0df5E27';
export const WETH = '0x4200000000000000000000000000000000000006';
export const USDC = '0x036CbD53842c5426634e7929541eC2318f3dCF7e';
export const FEES = [100, 500, 3000, 10000];
const EXPLORER = 'https://sepolia.basescan.org';
const SELECTOR = '0xc6a5026a'; // quoteExactInputSingle((address,address,uint256,uint24,uint160))
const word = value => value.toString(16).replace(/^0x/, '').toLowerCase().padStart(64, '0');
const decimal = (v, d) => (v / 10n**BigInt(d)).toString() + (v % 10n**BigInt(d) ? '.' + (v % 10n**BigInt(d)).toString().padStart(d,'0').replace(/0+$/,'') : '');
export function inputWei(value) {
  if (typeof value !== 'string' || !/^0\.\d{1,18}$/.test(value)) throw Error('Enter a WETH amount between 0.000001 and 0.1.');
  const result = BigInt(value.slice(2).padEnd(18, '0'));
  if (result < 10n**12n || result > 10n**17n) throw Error('Enter a WETH amount between 0.000001 and 0.1.');
  return result;
}
function calldata(amount, fee) { return SELECTOR + [WETH, USDC, amount, BigInt(fee), 0n].map(word).join(''); }
async function transport(method, params) {
  const url = process.env.BASE_SEPOLIA_RPC_URL || 'https://sepolia.base.org';
  const r = await fetch(url, {method:'POST', headers:{'content-type':'application/json'}, body:JSON.stringify({id:1,jsonrpc:'2.0',method,params}), signal:AbortSignal.timeout(5500)});
  if (!r.ok) throw Error('RPC unavailable');
  const data = await r.json();
  if (data.error || data.result == null) throw Error('RPC did not return a result');
  return data.result;
}
export async function quoteAmount(value, rpc = transport, now = Date.now) {
  const amount = inputWei(value);
  const [chain, block, gasPriceRaw] = await Promise.all([rpc('eth_chainId',[]), rpc('eth_getBlockByNumber',['latest',false]), rpc('eth_gasPrice',[])]);
  if (Number(BigInt(chain)) !== CHAIN || !block?.hash || !block.number) throw Error('Wrong network or incomplete RPC response.');
  const t = now(), age = t - Number(BigInt(block.timestamp))*1000;
  if (age > 120000 || age < -30000) throw Error('Stale or inconsistent Base Sepolia block timestamp.');
  const gasPrice = BigInt(gasPriceRaw);
  const reads = await Promise.all(FEES.map(async fee => {
    try {
      const result = await rpc('eth_call',[{to:QUOTER,data:calldata(amount, fee)},block.number]);
      if (!/^0x[0-9a-fA-F]{256}$/.test(result)) return null;
      const [out,,,gas] = result.slice(2).match(/.{64}/g).map(s=>BigInt('0x'+s));
      if (out <= 0n || gas <= 0n) return null;
      const gasCost = gas*gasPrice*out/amount;
      return {fee,out,net:out-gasCost,amountOut:decimal(out,6),gasEstimate:gas.toString(),estimatedL2GasInUSDC:decimal(gasCost,6)};
    } catch { return null; }
  }));
  const valid = reads.filter(Boolean).sort((a,b)=> a.net===b.net ? a.fee-b.fee : a.net>b.net ? -1 : 1);
  if (!valid.length || valid[0].net <= 0n) throw Error('No viable quoted route was returned. Abstain until liquidity and RPC availability are confirmed.');
  const routes = valid.map(({out,net,...r})=>({...r,positiveAfterL2Gas:net>0n,netAfterL2Gas:net<0n?'-'+decimal(-net,6):decimal(net,6),minOutAt50Bps:decimal(out*9950n/10000n,6)}));
  return {status:'quoted',network:'Base Sepolia',chainId:CHAIN,pair:'WETH / test USDC',amountIn:value,best:routes[0],routes,attemptedFeeTiers:FEES,blockNumber:BigInt(block.number).toString(),blockHash:block.hash,observedAt:new Date(t).toISOString(),expiresAt:new Date(t+30000).toISOString(),explorer:EXPLORER+'/address/'+QUOTER,blockExplorer:EXPLORER+'/block/'+BigInt(block.number),basis:'Same-block simulated exact-input quotes ranked by output less estimated L2 execution gas. L1 fees, approvals and realized fills excluded.'};
}
export default async function handler(req,res) {
  if (req.method !== 'GET') {res.setHeader('Allow','GET'); return res.status(405).json({status:'unavailable',reason:'GET only'});}
  const value = req.query?.amount ?? '0.001';
  try {inputWei(value);} catch(e) {return res.status(400).json({status:'invalid',reason:e.message});}
  try {const data = await quoteAmount(value); res.setHeader('Cache-Control','public, max-age=0, s-maxage=10, must-revalidate'); return res.status(200).json(data);}
  catch(e) {res.setHeader('Cache-Control','no-store'); return res.status(503).json({status:'unavailable',reason:e.message.includes('Abstain')?e.message:'Base Sepolia live quotes are unavailable or stale. No order should be released.'});}
}

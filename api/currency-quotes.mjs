// Price discovery only. No approval, address supplied by a user, transaction building or signing.
export const tokens={USDC:'0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913',EURC:'0x60a3E35Cc302bFA44Cb288Bc5a4F316Fdb1adb42'};
const quoter='0x3d4e44Eb1374240CE5F1B871ab261CD16335B76a',rpcUrl='https://mainnet.base.org',fees=[100,500,3000,10000];
const word=v=>BigInt(v).toString(16).padStart(64,'0'),positive=v=>/^\d{1,45}$/.test(String(v))&&BigInt(v)>0n;
export function parseSize(s){if(typeof s!=='string'||!/^\d{1,7}(\.\d{1,6})?$/.test(s))throw Error('Invalid receive amount');const [i,f='']=s.split('.'),n=BigInt(i)*1000000n+BigInt(f.padEnd(6,'0'));if(n<1000000n||n>1000000n*1000000n)throw Error('Receive amount must be 1 to 1,000,000');return n}
const fmt=n=>(BigInt(n)/1000000n)+'.'+(BigInt(n)%1000000n).toString().padStart(6,'0');
async function getJSON(url,init={}){const r=await fetch(url,{...init,cache:'no-store',signal:AbortSignal.timeout(5500)});if(!r.ok)throw Error('Provider unavailable');return r.json()}
async function rpc(method,params){const d=await getJSON(rpcUrl,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params})});if(d.error||d.result==null)throw Error('RPC unavailable');return d.result}
export async function quotes(receive,amount,{chain=rpc,json=getJSON,clock=Date.now}={}){
 if(!Object.hasOwn(tokens,receive))throw Error('Unsupported target');const raw=parseSize(amount),pay=receive==='EURC'?'USDC':'EURC',src=tokens[pay],dst=tokens[receive];
 const params=new URLSearchParams({network:'8453',version:'6.2',side:'BUY',srcToken:src,destToken:dst,srcDecimals:'6',destDecimals:'6',amount:String(raw)});
 const [net,head,v]=await Promise.all([chain('eth_chainId',[]),chain('eth_blockNumber',[]),json('https://api.paraswap.io/prices?'+params).then(x=>x.priceRoute).catch(()=>null)]);
 if(Number(net)!==8453)throw Error('Unexpected network');
 let valid=v&&v.network===8453&&v.side==='BUY'&&v.srcToken?.toLowerCase()===src.toLowerCase()&&v.destToken?.toLowerCase()===dst.toLowerCase()&&v.destAmount===String(raw)&&positive(v.srcAmount)&&Number.isSafeInteger(v.blockNumber)&&v.blockNumber>0&&Math.abs(Number(head)-v.blockNumber)<=15;
 let block=valid?'0x'+v.blockNumber.toString(16):head;
 let header=await chain('eth_getBlockByNumber',[block,false]).catch(()=>null);
 if(valid&&(!header||Number(header.number)!==Number(block))){valid=false;block=head;header=await chain('eth_getBlockByNumber',[head,false]);}
 if(!header||Number(header.number)!==Number(block)||!Number.isFinite(Number(header.timestamp))||Math.abs(clock()-Number(header.timestamp)*1000)>45000)throw Error('Stale market snapshot');
 const rows=await Promise.all(fees.map(async fee=>{try{const data='0xbd21704a'+[src,dst,raw,fee,0].map(word).join('');const hex=await chain('eth_call',[{to:quoter,data},block]);if(!/^0x[0-9a-f]{256}$/i.test(hex))return null;const cost=BigInt('0x'+hex.slice(2,66));if(cost<=0n)return null;return {source:'Uniswap v3',route:fee/10000+'% pool',raw:String(cost),gasUnits:String(BigInt('0x'+hex.slice(-64)))};}catch{return null}}));
 const routes=rows.filter(Boolean);if(valid)routes.push({source:'Velora',route:[...new Set((v.bestRoute||[]).flatMap(x=>(x.swaps||[]).flatMap(y=>(y.swapExchanges||[]).map(z=>String(z.exchange).slice(0,35)))))].slice(0,8).join(' + ')||'Routed quote',raw:v.srcAmount,gasUnits:positive(v.gasCost)?String(v.gasCost):null});
 routes.sort((a,b)=>BigInt(a.raw)<BigInt(b.raw)?-1:BigInt(a.raw)>BigInt(b.raw)?1:0);
 return {network:'Base mainnet',chainId:8453,pay,receive,amount:fmt(raw),block:Number(block),expiresAt:new Date(Number(header.timestamp)*1000+45000).toISOString(),velora:valid?'quoted':'unavailable or outside freshness window',routes:routes.map(x=>({...x,input:fmt(x.raw),rate:(Number(x.raw)/Number(raw)).toFixed(6)}))};
}
export default async function handler(req,res){res.setHeader('Cache-Control','no-store');if(req.method!=='GET')return res.status(405).json({reason:'GET only'});const {receive='EURC',amount='1000'}=req.query||{};try{parseSize(amount);if(!Object.hasOwn(tokens,receive))throw Error()}catch{return res.status(400).json({reason:'Choose USDC or EURC and a receive amount between 1 and 1,000,000.'})}try{return res.json(await quotes(receive,amount))}catch{return res.status(503).json({reason:'Fresh comparable quotes unavailable. No transfer was attempted.'})}}

// Public read-only verification. Signing keys belong to the separate local operator CLI.
import record from '../integrations/evm/evidence/base-sepolia-governance.json' with {type:'json'};
export const FACTORY='0xd0B7fb73518a6F02A06213c909EcB9F410C48Da8', IMPLEMENTATION='0xcD82b509a099B69e612eBC8c20bBe9f900b17402';
const USDC='0x036CbD53842c5426634e7929541eC2318f3dCF7e', EXPLORER='https://sepolia.basescan.org', EVENT='0x9c24f54c84c9dc02f5a31e02e7efab3638e2c2364bed59035fee5a11e8a7f88b';
const addr=x=>String(x||'').toLowerCase(), word=x=>addr(x).replace(/^0x/,'').padStart(64,'0'), same=(a,b)=>addr(a)===addr(b);
async function request(method,params) {
 const r=await fetch('https://sepolia.base.org',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params}),signal:AbortSignal.timeout(5500)});
 if(!r.ok)throw Error('RPC unavailable');
 const data=await r.json();if(data.error){const e=Error('RPC or execution error');e.revert=data.error.data?.data??data.error.data;throw e;}
 return data.result;
}
export async function governanceStatus(env=process.env,rpc=request) {
 const [chain,impl]=await Promise.all([rpc('eth_chainId',[]),rpc('eth_call',[{to:FACTORY,data:'0x5c60da1b'},'latest'])]);
 if(Number(BigInt(chain))!==84532 || !same(impl,'0x'+word(IMPLEMENTATION)))throw Error('Official Base Sepolia deployment mismatch');
 const base={status:'catalog-verified',network:'Base Sepolia',chainId:84532,factory:FACTORY,implementation:IMPLEMENTATION,factoryExplorer:EXPLORER+'/address/'+FACTORY,observedAt:new Date().toISOString(),reason:'Official Bloxchain deployment verified. Team account and transaction evidence have not been configured.'};
 const account=env.BLOX_ACCOUNT_ADDRESS, allowed=env.BLOX_ALLOWED_TX, denied=env.BLOX_DENIED_TX;
 if(!account&&!allowed&&!denied)return base;
 if(!/^0x[0-9a-f]{40}$/i.test(account)||![allowed,denied].every(h=>/^0x[0-9a-f]{64}$/i.test(h))||same(allowed,denied))return {...base,reason:'Incomplete or invalid public evidence settings.'};
 const [clone,ar,dr,a,d]=await Promise.all([rpc('eth_call',[{to:FACTORY,data:'0x00ae3676'+word(account)},'latest']),rpc('eth_getTransactionReceipt',[allowed]),rpc('eth_getTransactionReceipt',[denied]),rpc('eth_getTransactionByHash',[allowed]),rpc('eth_getTransactionByHash',[denied])]);
 const unverified=()=>({...base,reason:'The configured account/receipts did not satisfy the governed operation proof.'});
 if(!clone||BigInt(clone)!==1n||!ar||!dr||ar.status!=='0x1'||dr.status!=='0x0'||!a||!d||!same(a.to,account)||!same(d.to,account)||!same(a.input,d.input)||same(a.from,d.from)||!a.input?.startsWith('0xc696bdee')||BigInt(dr.blockNumber)>=BigInt(ar.blockNumber))return unverified();
 // Confirm the exact actor-role denial at the historical state before that attempt.
 let denial;try{await rpc('eth_call',[{from:d.from,to:account,data:d.input},'0x'+(BigInt(dr.blockNumber)-1n).toString(16)]);}catch(e){denial=e.revert;}
 if(!same(denial,'0xf37a3442'+word(d.from)))return unverified();
 if(!ar.logs?.some(l=>same(l.address,account)&&same(l.topics?.[0],EVENT)&&same(l.topics?.[2],'0x0be9292f'.padEnd(66,'0'))&&l.data?.slice(2,66)===word('5')))return unverified();
 const ownerRaw=await rpc('eth_call',[{to:account,data:'0x8da5cb5b'},ar.blockNumber]);
 if(!/^0x[0-9a-f]{64}$/i.test(ownerRaw))return unverified();
 // Require transition of the USDC transfer allowlist across the authorized action.
 const query={from:'0x'+ownerRaw.slice(-40),to:account,data:'0xb7e72a9d'+'a9059cbb'.padEnd(64,'0')};
 const [prior,after]=await Promise.all([rpc('eth_call',[query,'0x'+(BigInt(ar.blockNumber)-1n).toString(16)]),rpc('eth_call',[query,ar.blockNumber])]);
 const included=s=>(s?.slice(2).match(/.{64}/g)||[]).slice(2).some(w=>same(w,word(USDC)));
 if(included(prior)||!included(after))return unverified();
 return {...base,status:'governance-verified',account,reason:'Owner-signed treasury asset policy was denied to the researcher and applied by the broadcaster.',evidence:{allowed,denied,allowedExplorer:EXPLORER+'/tx/'+allowed,deniedExplorer:EXPLORER+'/tx/'+denied,accountExplorer:EXPLORER+'/address/'+account,asset:USDC,approval:'ERC20 transfer target allowlist',researcher:d.from,broadcaster:a.from}};
}
export default async function handler(req,res) {
 if(req.method!=='GET'){res.setHeader('Allow','GET');return res.status(405).json({status:'unavailable',reason:'GET only'});}
 try{const settings=['BLOX_ACCOUNT_ADDRESS','BLOX_ALLOWED_TX','BLOX_DENIED_TX'].some(k=>process.env[k])?process.env:{BLOX_ACCOUNT_ADDRESS:record.account,BLOX_ALLOWED_TX:record.allowed,BLOX_DENIED_TX:record.denied};const v=await governanceStatus(settings);res.setHeader('Cache-Control','public, max-age=0, s-maxage=15');return res.status(200).json(v);}
 catch{res.setHeader('Cache-Control','no-store');return res.status(503).json({status:'unavailable',reason:'Base Sepolia chain evidence unavailable.'});}
}

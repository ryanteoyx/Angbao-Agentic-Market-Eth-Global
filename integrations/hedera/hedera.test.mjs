import assert from 'node:assert/strict';
import {test} from 'node:test';
import {getHederaQuote,parseHbar,address} from './read.mjs';
import {checkPolicy,parseRecommendation,nextQuoteOK,recommend} from './policy.mjs';

const w=n=>BigInt(n).toString(16).padStart(64,'0'),pack=(...n)=>'0x'+n.map(w).join('');
const fetcher=(mutate=x=>x)=>async(url,req)=>{
  assert.equal(url,'https://testnet.hashio.io/api');
  const request=JSON.parse(req.body); const {method,params}=request;
  const tag='0x1337';let result;
  if(method==='eth_chainId')result='0x128';
  if(method==='eth_blockNumber')result=tag;
  if(method==='eth_getBlockByNumber'){assert.equal(params[0],tag);result={timestamp:'0x'+Math.floor(Date.now()/1000).toString(16)};}
  if(method==='eth_call'){
    assert.equal(params[1],tag);const s=params[0].data.slice(0,10);
    if(s==='0xd06ca61f') {assert.equal(params[0].to,address('0.0.19264'));result=pack(32,2,1000000,24000);}
    if(s==='0x0902f1ac')result=pack(24080,1000000,0);
    if(s==='0x0dfe1681')result=pack(5449);
    if(s==='0xd21220a7')result=pack(15058);
  }
  return {ok:true,json:async()=>({result:mutate(result,request)})};
};
const m={size:'full',maxHbar:'0.01',impactLimitBps:50};
test('only positive, precise, bounded decimal HBAR',()=>{assert.equal(parseHbar('0.01000000'),1000000n);for(const a of ['0','-1','1e2','0.000000001','1001',1]) assert.throws(()=>parseHbar(a));});
test('quote uses one block for router and pool and encodes 6 decimal test USDC',async()=>{const q=await getHederaQuote('0.01',fetcher());assert.equal(q.expectedUsdc,'0.024000');assert.equal(q.minUsdc,'0.023880');assert.equal(q.priceImpactBps,33);assert.equal(q.block,4919);assert.ok(checkPolicy(q,m));});
test('wrong network cannot receive quotes',async()=>{await assert.rejects(()=>getHederaQuote('0.01',fetcher((v,r)=>r.method==='eth_chainId'?'0x127':v)),/Wrong network/);});
test('wrong reserve currencies, stale block and broken quote all reject',async()=>{for(const mutate of [(v,r)=>r.params[0]?.data==='0xd21220a7'?pack(99):v,(v,r)=>r.method==='eth_getBlockByNumber'?{timestamp:'0x1'}:v,(v,r)=>r.params[0]?.data?.startsWith('0xd06ca61f')?pack(32,2,1000000,0):v]) await assert.rejects(()=>getHederaQuote('0.01',fetcher(mutate)));});
test('policy blocks stale, excess size, unsafe slippage, unapproved route',async()=>{const q=await getHederaQuote('0.01',fetcher());for(const edit of [{amountHbar:'1.01'},{expiresAt:new Date(0).toISOString()},{priceImpactBps:101},{chainId:295},{slippageLimitBps:100},{routerId:'0.0.123'},{minUsdcRaw:'0'}])assert.throws(()=>checkPolicy({...q,...edit},m));});
test('AI cannot supply arbitrary actions; explicit decrease in output blocks signing',()=>{assert.throws(()=>parseRecommendation({action:'transfer',reason:'unlimited'}));assert.throws(()=>parseRecommendation({action:'hold',reason:''}));assert.deepEqual(parseRecommendation('{"action":"half","reason":"High impact"}'),{action:'half',reason:'High impact'});assert.throws(()=>nextQuoteOK({amountTinybar:'100',minUsdcRaw:'10'},{amountTinybar:'100',minUsdcRaw:'9'}));});
test('missing model never silently simulates a decision',async()=>{await assert.rejects(()=>recommend({quotes:{},objective:'x',env:{}}),/No AI trade/);});
test('AI adapter can choose hold without access to the signer',async()=>{const d=await recommend({quotes:{},objective:'hold',env:{ANGBAO_OLLAMA_MODEL:'local',HEDERA_TESTNET_ECDSA_KEY:'no-disclosure'},fetcher:async(url,req)=>{assert.ok(!req.body.includes('no-disclosure'));return {ok:true,json:async()=>({message:{content:'{"action":"hold","reason":"Cost exceeds mandate."}'}})};}});assert.equal(d.action,'hold');});
test('offline-signed transaction locks chain, input size, router, recipient, floor and deadline',async()=>{
  const {Wallet,Transaction}=await import('ethers');
  const {buildEnvelope,abi}=await import('./envelope.mjs');
  const ephemeral=Wallet.createRandom();const q=await getHederaQuote('0.01',fetcher());
  const body=buildEnvelope(q,m,ephemeral.address);
  const signed=await ephemeral.signTransaction({...body,nonce:0,gasLimit:100_000n,gasPrice:1n});
  const decoded=Transaction.from(signed),args=abi.decodeFunctionData('swapExactETHForTokens',decoded.data);
  assert.equal(decoded.from,ephemeral.address);assert.equal(decoded.to.toLowerCase(),address('0.0.19264'));assert.equal(decoded.chainId,296n);assert.equal(decoded.value,10n**16n);
  assert.equal(args[0],23880n);assert.deepEqual(Array.from(args[1],s=>s.toLowerCase()),[address('0.0.15058'),address('0.0.5449')]);assert.equal(args[2],ephemeral.address);assert.equal(Number(args[3]),Date.parse(q.expiresAt)/1000);
});
test('inventory alternatives report the shortage and excess in the same token units',async()=>{const {alternatives}=await import('./reserve.mjs');const rows=alternatives({targetRaw:'15000',balanceRaw:'0'},{half:{amountHbar:'0.005',minUsdcRaw:'11500'},full:{amountHbar:'0.01',minUsdcRaw:'23000'}});assert.equal(rows[0].remainingShortfall,'0.015000');assert.equal(rows[1].remainingShortfall,'0.003500');assert.equal(rows[2].projectedSurplus,'0.008000')});

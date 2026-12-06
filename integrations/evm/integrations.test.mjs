import test from 'node:test';
import assert from 'node:assert/strict';
import {encodeFunctionData,parseAbi} from 'viem';
import {inputWei,quoteAmount,FEES,QUOTER,WETH,USDC} from '../../api/uniswap-quote.mjs';
import {governanceStatus,FACTORY,IMPLEMENTATION} from '../../api/bloxchain-status.mjs';
import {distinctActors,MINT} from './governance.mjs';
const now=Date.parse('2026-12-06T08:00:00Z');
const word=v=>BigInt(v).toString(16).padStart(64,'0');
const addr=n=>'0x'+n.toString(16).padStart(40,'0');
const tag='0x7ab';
function quoteRpc({old=false,chain=84532,noLiquidity=false}={}) {
 return async(method,params)=>{
   if(method==='eth_chainId')return '0x'+chain.toString(16);
   if(method==='eth_getBlockByNumber')return {hash:'0x'+'11'.repeat(32),number:tag,timestamp:'0x'+(now/1000-(old?180:0)).toString(16)};
   if(method==='eth_gasPrice')return '0x1';
   const [{to,data},block]=params; assert.equal(block,tag);assert.equal(to,QUOTER);
   const i=FEES.findIndex(fee=>data===encodeFunctionData({abi:parseAbi(['function quoteExactInputSingle((address tokenIn,address tokenOut,uint256 amountIn,uint24 fee,uint160 sqrtPriceLimitX96)) returns (uint256,uint160,uint32,uint256)']),functionName:'quoteExactInputSingle',args:[{tokenIn:WETH,tokenOut:USDC,amountIn:1000000000000000n,fee,sqrtPriceLimitX96:0n}]}));assert.notEqual(i,-1);
   if(noLiquidity || i===1)throw Error('pool reverted');
   return '0x'+[i===2?2000000:1000000,5,1,80000].map(word).join('');
 };
}
test('same block, ABI-correct calls, exact input, best valid route and expiration',async()=>{
 const q=await quoteAmount('0.001',quoteRpc(),()=>now);
 assert.equal(q.best.fee,3000);assert.equal(q.best.amountOut,'2');assert.equal(q.best.minOutAt50Bps,'1.99');assert.equal(q.routes.length,3);assert.equal(Date.parse(q.expiresAt)-now,30000);
});
test('limits are strict, finite, fixed-point testnet inputs',()=>{
 for(const bad of ['0','1','1e-5','-0.01','0.0000000000000000001','0.00000099','0.100000000000000001', ['0.001']])assert.throws(()=>inputWei(bad));
 assert.equal(inputWei('0.1'),100000000000000000n);
});
test('abstains when all live routes fail, or chain/block time is wrong',async()=>{
 for(const x of [{noLiquidity:true},{old:true},{chain:1}])await assert.rejects(quoteAmount('0.001',quoteRpc(x),()=>now));
});
const acct=addr(1), research=addr(2), op=addr(3), owner=addr(4), hashA='0x'+'11'.repeat(32),hashD='0x'+'22'.repeat(32);
const env={BLOX_ALLOWED_TX:hashA,BLOX_DENIED_TX:hashD,BLOX_ACCOUNT_ADDRESS:acct};
const fixture=(mut={})=>async(method,p)=>{
 if(method==='eth_chainId')return '0x14a34';
 if(method==='eth_getTransactionReceipt')return p[0]===hashA?{status:'0x1',blockNumber:'0x22',logs:[{address:acct,topics:['0x9c24f54c84c9dc02f5a31e02e7efab3638e2c2364bed59035fee5a11e8a7f88b','','0x0be9292f'.padEnd(66,'0')],data:'0x'+word(mut.innerFail?6:5)}]}:{status:'0x0',blockNumber:'0x18'};
 if(method==='eth_getTransactionByHash')return {to:acct,input:'0xc696bdee'+(mut.differentCall&&p[0]===hashD?'01':'00'),from:p[0]===hashA?op:research};
 const [{data},block]=p;
 if(data==='0x5c60da1b')return '0x'+word(IMPLEMENTATION);
 if(data.startsWith('0x00ae3676'))return '0x'+word(mut.fake?0:1);
 if(data==='0x8da5cb5b')return '0x'+word(owner);
 if(data.startsWith('0xc696bdee')){const e=Error('reverted');e.revert=mut.wrongDenial?'0x00':'0xf37a3442'+word(research);throw e;}
 if(data.startsWith('0xb7e72a9d'))return '0x'+word(32)+(block==='0x22'&&!mut.noChange?word(1)+word(USDC):word(0));
 throw Error('unknown');
};
test('catalog addresses match pinned contracts SDK',()=>{assert.equal(MINT.factory,FACTORY);assert.equal(MINT.implementation,IMPLEMENTATION);});
test('requires separate, nonzero actors',()=>{distinctActors(acct,research,op,owner);assert.throws(()=>distinctActors(acct,research,op,acct));assert.throws(()=>distinctActors(acct,research,op,addr(0)));});
test('unconfigured official factory is not a qualifying team deployment',async()=>{assert.equal((await governanceStatus({},fixture())).status,'catalog-verified');});
test('proves identical action rejected by role and completed with state change',async()=>{const v=await governanceStatus(env,fixture());assert.equal(v.status,'governance-verified');assert.equal(v.evidence.denied,hashD);});
test('rejects unrelated, wrong-role, missing-state and inner-failure evidence',async()=>{for(const mut of [{fake:true},{wrongDenial:true},{innerFail:true},{differentCall:true},{noChange:true}])assert.equal((await governanceStatus(env,fixture(mut))).status,'catalog-verified');});

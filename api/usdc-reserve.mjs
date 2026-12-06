// Circle-listed Hedera TESTNET USDC. This adapter only reads public data.
import {rpc,address,units,WRAPPED_ID,ROUTER_ID,MIRROR} from '../integrations/hedera/read.mjs';
const token='0.0.429274',account='0.0.11759455',factory='0x00000000000000000000000000000000000026e7',word=x=>BigInt(x).toString(16).padStart(64,'0');
export async function reserveSnapshot(){
 const [chain,block]=await Promise.all([rpc('eth_chainId',[]),rpc('eth_blockNumber',[])]);if(Number(chain)!==296)throw Error('Unexpected network');
 const call=(to,data)=>rpc('eth_call',[{to,data},block]);
 const [pair,quote,balances]=await Promise.all([call(factory,'0xe6a43905'+word(address(WRAPPED_ID))+word(address(token))),call(address(ROUTER_ID),'0xd06ca61f'+word(1000000)+word(64)+word(2)+word(address(WRAPPED_ID))+word(address(token))),fetch(MIRROR+'/accounts/'+account+'/tokens?token.id='+token,{signal:AbortSignal.timeout(8500)})]);
 if(!balances.ok||!/^0x[0-9a-f]{64}$/i.test(pair)||!BigInt(pair)||!/^0x[0-9a-f]{256}$/i.test(quote))throw Error('Reserve snapshot unavailable');
 const [offset,len,input,output]=quote.slice(2).match(/.{64}/g).map(x=>BigInt('0x'+x));if(offset!==32n||len!==2n||input!==1000000n||output<=0n)throw Error('Invalid route quote');
 const row=(await balances.json()).tokens.find(x=>x.token_id===token);if(row&&(!Number.isSafeInteger(row.balance)||row.balance<0))throw Error('Invalid account balance');
 return {network:'Hedera testnet',token,account,associated:!!row,balance:units(row?.balance??0,6),observedAt:new Date().toISOString(),quoteBlock:Number(block),pool:'0x'+pair.slice(-40),quoteInputHbar:'0.01',quotedUsdc:units(output,6)};
}
export default async function handler(req,res){res.setHeader('Cache-Control','no-store');if(req.method!=='GET')return res.status(405).json({reason:'GET only'});try{return res.json(await reserveSnapshot())}catch{return res.status(503).json({reason:'USDC balance or quote unavailable.'})}}

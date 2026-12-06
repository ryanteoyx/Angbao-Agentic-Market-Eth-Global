import {Interface,getAddress} from 'ethers';
import {address,CHAIN_ID,ROUTER_ID,WRAPPED_ID,USDC_ID} from './read.mjs';
import {checkPolicy} from './policy.mjs';
export const abi=new Interface(['function swapExactETHForTokens(uint256,address[],address,uint256) payable returns(uint256[])']);
export function buildEnvelope(fresh,mandate,owner,now=Date.now()){
  checkPolicy(fresh,mandate,now);
  return {chainId:CHAIN_ID,type:0,to:address(ROUTER_ID),value:BigInt(fresh.amountTinybar)*10000000000n,data:abi.encodeFunctionData('swapExactETHForTokens',[BigInt(fresh.minUsdcRaw),[address(WRAPPED_ID),address(USDC_ID)],getAddress(owner),Math.floor(Date.parse(fresh.expiresAt)/1000)])};
}

import {allocate} from './funding.js';
export const defaultMandate={budget:3,limit:150,slippage:50,shared:true};
export const legacy={id:'AB-001',title:'Treasury rebalance',sell:120,buy:60,price:.6,delay:.1,signal:'Favorable',coordinated:true,mandate:defaultMandate};
export const initial={...legacy,id:'FX-001',asset:'USDC',title:'Euro settlement funding',sell:120000,buy:60000,mandate:{...defaultMandate,limit:150000,budget:.60}};
const round=n=>Math.round(n*1e6)/1e6;
export function assess(d){
 for(const n of [d.sell,d.buy,d.price,d.delay,d.mandate.budget,d.mandate.limit,d.mandate.slippage])if(!Number.isFinite(n)||n<0)throw Error('Use finite, nonnegative inputs.');
 if(!d.sell)throw Error('Strategy A needs a positive sale amount.');
 const compatible=d.coordinated&&d.mandate.shared;
 const net=compatible?d.sell-d.buy:d.sell, amount=Math.abs(net), gross=d.sell+d.buy;
 const overLimit=amount>d.mandate.limit;
 // The replay can execute the requested size or hold. A report cannot authorize resizing.
 const value=overLimit?0:round(amount/(d.asset==='USDC'?120000:120)), cost=round(d.price+d.delay),delta=round(value-cost);
 const depth={value,price:d.price,delay:d.delay,agents:d.buy>0&&d.mandate.shared?['Strategy A','Strategy B']:['Strategy A'],decision:'Trade at the requested size or hold.'};
 const allocation=allocate(depth,d.mandate.budget);
 const beforeValue=d.sell>d.mandate.limit?0:round(d.sell/(d.asset==='USDC'?120000:120));
 const before=allocate({...depth,value:beforeValue,agents:['Strategy A']},d.mandate.budget);
 const fund=d.asset==='USDC'?allocation.queue[0].status==='Fund':delta>0&&d.price<=d.mandate.budget;
 let action='Hold',reason='Existing evidence does not justify trading.';
 if(!compatible)reason='Separate review required for the two original instructions.';
 else if(!amount)reason='Offsetting intentions leave no external exposure.';
 else if(overLimit)reason='Residual exceeds the treasury size limit.';
 else if(fund&&d.signal==='Favorable'){action=net>0?'Sell':'Buy';reason='The observed signal supports a bounded rebalance.'}
 else if(fund)reason='Adverse evidence favors waiting.';
 const researchReason=overLimit?'The order exceeds the size limit. Neither signal outcome can authorize this order.':!amount?'No external order remains to investigate.':delta<=0?'Expected decision value does not exceed acquisition and delay costs.':!fund?allocation.queue[0].reason:'The report can change an eligible decision and its price fits the budget.';
 const windowFunded=allocation.queue[1].status==='Fund';
 const windowOutcome=!windowFunded?'Wait for the next batch. No settlement evidence was purchased.':d.windowSignal==='Open'?'Use the current batch in this simulation.':d.windowSignal==='Delayed'?'Wait for the next batch. The modeled signal indicates a delay.':'Await the funded settlement check.';
 return {windowOutcome,allocation,before,researchReason,compatible,net,amount,gross,external:compatible?amount:gross,value,cost,delta,fund,action,reason,compared:compatible?Math.min(d.buy,d.sell):0};
}
export function review(d){const r=assess(d);return {key:crypto.randomUUID(),at:new Date().toISOString(),decision:structuredClone(d),result:r,mode:'Scenario replay'};}

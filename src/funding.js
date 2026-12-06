// Exhaustive budget allocation over two distinct research tasks. Costs and values are modeled USD.
const rnd=n=>Math.round(n*1e6)/1e6;
export function allocate(depth,budget){
 const queue=[{key:'depth',label:'Liquidity assessment',...depth},{key:'window',label:'Settlement-window check',value:.88,price:.55,delay:.10,agents:['Settlement agent'],decision:'Choose the current settlement batch or wait for the next window.'}].map(q=>({...q,net:rnd(q.value-q.price-q.delay)}));
 let best={score:0,spent:0,picks:[]};
 for(const picks of [[0],[1],[0,1]]){const spent=rnd(picks.reduce((s,i)=>s+queue[i].price,0)),score=rnd(picks.reduce((s,i)=>s+queue[i].net,0));if(spent<=budget&&picks.every(i=>queue[i].net>0)&&(score>best.score||(score===best.score&&spent<best.spent)))best={score,spent,picks}}
 return {budget,spent:best.spent,remaining:rnd(budget-best.spent),expectedNet:best.score,queue:queue.map((q,i)=>({...q,status:best.picks.includes(i)?'Fund':q.net<=0?'Skip':'Defer',reason:best.picks.includes(i)?'Selected within the shared budget.':q.net<=0?'The expected benefit does not cover acquisition and delay.':q.price>budget?'Acquisition exceeds the entire budget.':'Another request has higher total expected net value within the shared budget.'})),purchases:best.picks.map(i=>({evidence:queue[i].key,consumers:queue[i].agents,cost:queue[i].price}))};
}

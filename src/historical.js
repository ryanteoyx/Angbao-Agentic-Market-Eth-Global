// Both policies target exactly the same net EURC inventory before the deadline.
// Precommitted sizes and permission. Each observed open is only the simulated fill benchmark.
export function replay(opens,buy,offset,bps,overhead,permitted=true){
 if(![buy,offset,bps,overhead].every(x=>Number.isFinite(x)&&x>=0)||offset>buy||!opens.length)throw Error('Invalid historical replay');
 const days=opens.map(([date,rate])=>{if(!(rate>0))throw Error('Invalid opening price');const net=buy-offset,fee0=(buy+offset)*rate*bps/10000,fee1=permitted?net*rate*bps/10000:fee0,admin=permitted&&offset>0?overhead:0;return{date,rate,net,costIndependent:net*rate+fee0,costCoordinated:net*rate+fee1+admin,fee0,fee1,admin,difference:fee0-fee1-admin}});
 const sum=k=>days.reduce((s,d)=>s+d[k],0);return {days,independentFees:sum('fee0'),coordinatedFees:sum('fee1'),admin:sum('admin'),difference:sum('difference'),winning:days.filter(d=>d.difference>1e-9).length,losing:days.filter(d=>d.difference< -1e-9).length};
}

export function timingReplay(windows,targetEURC,feeBps=10){
 const cost=rate=>targetEURC*rate*(1+feeBps/10000);
 return windows.map(({date,at10,at11})=>({date,immediate:cost(at10),later:cost(at11),laterMinusImmediate:cost(at11)-cost(at10)}));
}

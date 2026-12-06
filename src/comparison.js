// Matched implementation-cost experiment. USD inputs are scenario assumptions.
export const cases = {
  standard: { label: 'Shared treasury', sell: 120, buy: 60, shared: true, overhead: .12 },
  costly: { label: 'Expensive coordination', sell: 120, buy: 60, shared: true, overhead: 1.80 },
  separate: { label: 'Separate mandates', sell: 120, buy: 60, shared: false, overhead: .12 },
};
export function compare(c) {
  // All desks must rebalance by the same deadline. A report changes venue/timing
  // and cuts expected implementation cost per external HBAR from .02 to .01.
  return [[false,false],[true,false],[false,true],[true,true]].map(([reuse,cross])=>{
    const label = reuse ? (cross?'Joint decision':'Shared research') : (cross?'Coordinate orders':'Independent desks');
    if(cross && !c.shared) return { label, eligible:false };
    const legs=(cross?[Math.abs(c.sell-c.buy)]:[c.sell,c.buy]).filter(n=>n>0);
    const groups=reuse && legs.length?[legs.reduce((a,b)=>a+b,0)]:legs;
    const funded=groups.filter(size=>size*.01>.70);
    const research=funded.length*.70, informed=funded.reduce((a,b)=>a+b,0);
    const volume=legs.reduce((a,b)=>a+b,0);
    const execution=volume*.02-informed*.01, coordination=cross?c.overhead:0;
    return {label,eligible:true,volume,reports:funded.length,research,execution,coordination,total:Math.round((research+execution+coordination)*100)/100};
  });
}

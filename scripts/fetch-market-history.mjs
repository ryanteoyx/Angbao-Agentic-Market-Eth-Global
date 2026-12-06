// Reproduce the November fixture. Use one complete UTC month and drop the inclusive Dec 1 candle.
import {writeFile} from 'node:fs/promises';
const start='2026-11-01T00:00:00Z',end='2026-12-01T00:00:00Z',series={};
for(const pair of ['EURC-USDC','HBAR-USD']){const url='https://api.exchange.coinbase.com/products/'+pair+'/candles?granularity=86400&start='+start+'&end='+end;const r=await fetch(url);if(!r.ok)throw Error(pair+' '+r.status);const raw=await r.json(),bars=raw.filter(x=>x[0]*1000>=Date.parse(start)&&x[0]*1000<Date.parse(end)).sort((a,b)=>a[0]-b[0]);if(bars.length!==30||bars.some((x,i)=>x[0]*1000!==Date.parse(start)+i*86400000||!Number.isFinite(x[3])||x[3]<=0||x[5]<=0))throw Error('Missing, invalid or duplicate candle');series[pair]={url,missingUTC:[],opens:bars.map(x=>[new Date(x[0]*1000).toISOString().slice(0,10),x[3]])}}
await writeFile(new URL('../data/november-opens.json',import.meta.url),JSON.stringify({start,end,intervalSeconds:86400,source:'Coinbase Exchange',fields:['UTC date','open'],series},null,2)+'\n');
// A fixed 10:00 vs 11:00 UTC settlement window. Three bounded requests avoid the venue's candle limit.
const hourly=new Map(),urls=[];
for(const [a,z] of [['11-01','11-11'],['11-11','11-21'],['11-21','12-01']]){
 const u='https://api.exchange.coinbase.com/products/EURC-USDC/candles?granularity=3600&start=2026-'+a+'T00:00:00Z&end=2026-'+z+'T00:00:00Z';urls.push(u);const r=await fetch(u);if(!r.ok)throw Error('Hourly feed unavailable');for(const x of await r.json()){const iso=new Date(x[0]*1000).toISOString();if(iso.slice(0,7)!=='2026-11')continue;if(x[3]<=0||x[5]<=0)throw Error('Invalid hour');hourly.set(iso,x[3])}}
if(hourly.size!==720)throw Error('Incomplete hourly window');
const windows=series['EURC-USDC'].opens.map(([date])=>{const a=hourly.get(date+'T10:00:00.000Z'),z=hourly.get(date+'T11:00:00.000Z');if(!a||!z)throw Error('Missing settlement window');return {date,at10:a,at11:z}});
await writeFile(new URL('../data/november-windows.json',import.meta.url),JSON.stringify({urls,source:'Coinbase Exchange EURC-USDC',intervalSeconds:3600,validatedHours:hourly.size,missingHours:0,windows},null,2)+'\n');

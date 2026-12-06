import React from 'react';
const repo='https://github.com/ryanteoyx/Angbao-Agentic-Market-Eth-Global/blob/main/integrations/hedera/evidence/';
export default function ReserveExecution({record:r}){
 const s=r.settlement,choice=r.ai.action,selected=r.inventory.choices.find(x=>x.action===choice);
 const traded=s?.result==='SUCCESS'&&r.status==='confirmed';
 return <section className="panel evidence-card"><div className="panel-head"><h2>Treasury reserve decision</h2><span className="eyebrow">HEDERA TESTNET · RECORDED</span></div><div className="panel-body">
 <h3>{traded?'AI selected '+selected.amountHbar+' test HBAR · swap confirmed':r.status==='held'?'AI selected hold':'Order withheld'}</h3>
 <p>The treasury held {r.inventory.currentTestUsdc} units of pool token {r.inventory.token} against a target of {r.inventory.targetTestUsdc}. The model compared three choices under one mandate.</p>
 <div className="table-wrap"><table><thead><tr>{['Choice','Input HBAR','Protected reserve','Estimated fee HBAR'].map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>{r.inventory.choices.map(x=><tr key={x.action}><td>{x.action}{choice===x.action?' · selected':''}</td><td>{x.amountHbar}</td><td>{x.minimumResultingReserve}</td><td>{x.estimatedFeeHbar}</td></tr>)}</tbody></table></div>
 <p><b>{r.ai.model}</b> · SaucerSwap V1 · block {r.block?.toLocaleString('en-US')}</p><p><b>Model rationale</b> · {r.ai.reason}</p>{traded?<>{[['Actual token credit',s.outputTestUsdc],['Reserve after credit',s.reserveAfterCredit],['Actual network fee',s.networkFeeHbar+' test HBAR'],['Total treasury debit',s.totalDebitHbar+' test HBAR']].map(([k,v])=><div className="data-line" key={k}><span>{k}</span><code>{v}</code></div>)}<p>The network fee and swap input are separate. This testnet run demonstrates an inventory decision. It does not establish profitability.</p><a href={s.mirror} target="_blank" rel="noreferrer">Verify AI-selected swap on Hedera ↗</a></>:<p>No transaction submitted. {r.reason}</p>}
 <p><a href={repo+'ai-reserve-decision.json'} target="_blank" rel="noreferrer">Inspect raw decision and quotes ↗</a> · <a href={repo+'reserve-model-evaluation.json'} target="_blank" rel="noreferrer">Review 12 development cases ↗</a></p></div></section>;
}

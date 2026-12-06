import React from 'react';
import {FileCheck2,ExternalLink} from 'lucide-react';
import ai from '../integrations/hedera/evidence/local-ai-decision.json';
import routes from '../integrations/evm/evidence/uniswap-quote.json';
import policy from '../integrations/evm/evidence/local-fork-rehearsal.json';
const base='https://github.com/ryanteoyx/Angbao-Agentic-Market-Eth-Global/blob/main/integrations/';
export default function PartnerEvidence({kind}){
 const h=kind==='Hedera',u=kind==='Uniswap',file=h?'hedera/evidence/local-ai-decision.json':u?'evm/evidence/uniswap-quote.json':'evm/evidence/local-fork-rehearsal.json';
 const rows=h?[['Model',ai.ai.model],['Decision',ai.ai.action.toUpperCase()],['Full / half test size',ai.quotes.full.amountHbar+' / '+ai.quotes.half.amountHbar+' HBAR'],['Observed block',ai.quotes.full.block],['Transaction','None · agent chose hold']]:u?[['Input',routes.amountIn+' WETH'],['Routes compared',routes.routes.length],['Preferred tier',routes.best.fee/10000+'%'],['Net quoted output',routes.best.netAfterL2Gas+' test USDC'],['Observed block',routes.blockNumber]]:[['Rehearsal chain','Local fork of Base Sepolia'],['Researcher attempt',policy.denial],['Authorized attempt',policy.innerStatus],['Allowlist transition',policy.allowlistConfirmed?'Verified on fork':'Unverified'],['Public transaction','None in this record']];
 return <section className="panel evidence-card"><div className="panel-head"><div className="group"><FileCheck2 size={16}/><h2>{h?'Recorded AI decision':u?'Recorded route comparison':'Governance rehearsal'}</h2></div><span className="eyebrow">{h||u?'ARCHIVED':'LOCAL FORK'}</span></div><div className="panel-body"><p>{h?ai.ai.reason:u?'A historical, same-block comparison. Request a fresh quote before making a new decision.':'Two actors attempted the same owner-signed update. These results verify the local rehearsal only.'}</p>{rows.map(([label,v])=><div className="data-line" key={label}><span>{label}</span><code>{v}</code></div>)}<a className="text-btn" href={base+file} target="_blank" rel="noreferrer">Inspect source record <ExternalLink size={13}/></a></div></section>
}

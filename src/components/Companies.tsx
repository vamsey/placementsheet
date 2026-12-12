import { ArrowUpRight, ChevronRight } from 'lucide-react'
import { companies, questions } from '../data'

type Props={route:string;onRoute:(route:string)=>void}
export default function Companies({route,onRoute}:Props) {
 const selected=route==='All companies'?'Google':route
 const sample=questions.filter(q=>q.routes.includes(selected))
 const focus=[...new Set(sample.map(q=>q.pattern))]
 return <section className="company-section wrap section" id="companies" aria-labelledby="company-title">
  <div className="company-intro"><p className="eyebrow">COMPANY-SPECIFIC DSA PREPARATION</p><h2 id="company-title" data-reveal="rise">A direction,<br/>not a guess.</h2><p data-reveal="rise">Preparing with a company in mind?<br/>Give your practice a destination.</p><p className="secondary-copy">Company-focused tracks are planned, subject to approved data sourcing. The routes here are illustrative.</p></div>
  <div className="company-panel" data-ui="company-route" data-reveal="settle"><div className="company-tabs" aria-label="Illustrative company routes">{companies.map(c=><button key={c} aria-pressed={selected===c} onClick={()=>onRoute(c)}>{c}</button>)}</div>
   <div className="company-route-content" key={selected}><div className="route-title"><span className="company-initial" aria-hidden="true">{selected[0]}</span><div><h3>{selected} prep path</h3><p>Example topic route</p></div><ArrowUpRight size={22}/></div>
   <p className="route-description">Build the patterns. Keep the revisions.<br/>See a route you can shape around your time.</p>
   <div className="route-map">{focus.map((f,i)=><div className="route-node" key={f}><span className={i===0?'node-dot active':'node-dot'}/><span>{f}</span><ChevronRight size={15}/></div>)}</div>
   <a className="ui-button" href="#practice" onClick={()=>onRoute(selected)}>Explore this sample route <ArrowUpRight size={16}/></a></div>
   <p className="ui-disclaimer">Illustrative routes, not verified interview history. No company endorsement.</p>
  </div>
 </section>
}

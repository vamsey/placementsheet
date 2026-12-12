import { useState } from 'react'
import { Search, ArrowUpRight, Circle, Check } from 'lucide-react'
import Attempt from './Attempt'
import type { AttemptData } from './Attempt'
import type { Question } from '../data'
import { questions, topics, companies, reviewRules } from '../data'

type Props={route:string;onRoute:(route:string)=>void}
export default function Practice({route,onRoute}:Props) {
 const [selected,setSelected]=useState<Question|null>(null)
 const [attempts,setAttempts]=useState<Record<string,AttemptData>>({})
 const [search,setSearch]=useState('')
 const [topic,setTopic]=useState('All topics')
 const visible=questions.filter(q=>(route==='All companies'||q.routes.includes(route))&&(topic==='All topics'||q.topic===topic)&&`${q.title} ${q.topic} ${q.pattern}`.toLowerCase().includes(search.trim().toLowerCase()))
 const reset=()=>{setSearch('');setTopic('All topics');onRoute('All companies')}
 return <section className="practice-section wrap section" id="practice" aria-labelledby="practice-title">
  <div className="section-head"><h2 id="practice-title" data-reveal="rise">A clearer path<br/>through DSA.</h2><p data-reveal="rise">Find a topic. Pick a question. Keep the next revision in sight.<br/><span className="secondary-copy">Original samples now. A curated 250-question path is the roadmap, not a live catalog.</span></p></div>
  <div className="practice-board" data-ui="practice-catalog" data-reveal="settle">
   <div className="board-top"><div className="sheet-title"><span className="sheet-mark" aria-hidden="true"><Check size={16}/></span><h3>Your practice sheet</h3></div><span className="sample-label">Interactive preview</span></div>
   <div className="filter-bar">
    <label className="search-field"><Search size={17} aria-hidden="true"/><span className="sr-only">Search questions</span><input type="search" placeholder="Find a question or pattern…" value={search} onChange={e=>setSearch(e.target.value)}/></label>
    <label className="select-field"><span>Topic</span><select aria-label="Topic" value={topic} onChange={e=>setTopic(e.target.value)}><option>All topics</option>{topics.map(t=><option key={t}>{t}</option>)}</select></label>
    <label className="select-field"><span>Company route</span><select aria-label="Company route" value={route} onChange={e=>onRoute(e.target.value)}><option>All companies</option>{companies.map(c=><option key={c}>{c}</option>)}</select></label>
    <span className="result-count" role="status">{visible.length} of {questions.length} samples</span>
   </div>
   <table className="question-table"><caption className="sr-only">Original sample practice questions. Select the circle to record an attempt.</caption>
    <thead><tr className="question-table-head"><th scope="col">Attempt</th><th scope="col">Question / pattern</th><th scope="col">Topic / illustrative routes</th><th scope="col">Difficulty</th><th scope="col">Est. time</th></tr></thead>
    <tbody>{visible.map(q=><tr className="question-row" key={q.id}>
     <td className="question-attempt"><button className={`attempt-button ${attempts[q.id]?'is-done':''}`} aria-label={`${attempts[q.id]?'Edit':'Record'} attempt for ${q.title}`} aria-pressed={Boolean(attempts[q.id])} title="Record your own attempt" onClick={()=>setSelected(q)}>{attempts[q.id]?.outcome==='independent'?<Check size={19}/>:<Circle size={19}/>}</button></td>
     <td className="question-identity"><strong>{q.title}</strong><span>{attempts[q.id]?reviewRules[attempts[q.id].outcome].label:q.pattern}</span></td>
     <td className="question-topic">{q.topic}<span className="route-tags">{q.routes.join(' / ')}</span></td>
     <td className="question-difficulty"><span className={`difficulty ${q.difficulty.toLowerCase()}`}>{q.difficulty}</span></td>
     <td className="question-time">{q.minutes} min</td>
    </tr>)}</tbody>
   </table>
   {!visible.length&&<div className="empty-state"><p>No questions match those filters.</p><button className="ui-button" onClick={reset}>Reset filters</button></div>}
   <div className="board-bottom"><span>Select a circle to record an attempt. Demo changes reset on refresh.</span><a href="#workflow">See the revision loop <ArrowUpRight size={15}/></a></div>
  </div>
  {selected&&<Attempt key={selected.id} question={selected} existing={attempts[selected.id]} onClose={()=>setSelected(null)} onSave={attempt=>{setAttempts(prev=>({...prev,[selected.id]:attempt}));setSelected(null)}}/>}
 </section>
}

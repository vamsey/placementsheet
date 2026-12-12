import { useState } from 'react'
import { RotateCcw, Circle } from 'lucide-react'
import { questions } from '../data'

export default function Workflow() {
 const [budget,setBudget]=useState(30)
 let remaining=budget
 const queue=questions.filter(q=>{if(q.minutes>remaining)return false;remaining-=q.minutes;return true})
 const total=queue.reduce((sum,q)=>sum+q.minutes,0)
 return <section className="light-field workflow-field" id="workflow" aria-labelledby="workflow-title"><div className="wrap workflow-inner">
  <div className="workflow-copy"><h2 id="workflow-title" data-reveal="rise">Fit prep into<br/>your day.</h2><p data-reveal="rise">A small queue beats an endless backlog. Choose your time and try a mix of new practice and revision.</p><div className="time-options" aria-label="Sample daily time budget">{[15,30,60].map(n=><button key={n} aria-pressed={budget===n} onClick={()=>setBudget(n)}>{n} min</button>)}</div><p className="secondary-copy">The planned product will save your availability, prioritise weak topics and rebalance missed days. This is a local demonstration.</p></div>
  <div className="plan-preview" data-ui="daily-plan" data-reveal="settle"><div className="plan-topline"><h3>Your next {budget} minutes</h3><span>Sample plan</span></div><div className="plan-summary" aria-live="polite"><strong>{total}</strong><span>of {budget} min planned</span></div><div className="plan-bar" role="progressbar" aria-label="Time allocated in sample plan" aria-valuemin={0} aria-valuemax={budget} aria-valuenow={total}><span style={{transform:`scaleX(${total/budget})`}}/></div><div className="plan-items" key={budget}>{queue.map((q,i)=><div className="plan-item" key={q.id}>{i===0?<RotateCcw size={18} aria-hidden="true"/>:<Circle size={18} aria-hidden="true"/>}<div><strong>{q.title}</strong><p>{i===0?'Review first. Recall without the hint.':`New practice. Focus on ${q.pattern.toLowerCase()}.`}</p></div><span>{q.minutes} min</span></div>)}</div><p className="ui-disclaimer">Illustrative effort estimates. Unallocated time is breathing room for notes and breaks, not hidden homework.</p></div>
 </div></section>
}

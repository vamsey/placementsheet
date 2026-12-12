import { useState } from 'react'
import type { Outcome, Question } from '../data'
import { reviewRules } from '../data'
import Modal from './Modal'

export type AttemptData={outcome:Outcome;note:string}
export function OutcomeControl({outcome,onChange}:{outcome:Outcome;onChange:(v:Outcome)=>void}) {
 const values:Outcome[]=['independent','hints','retry']
 return <div className="outcome-control" aria-label="Self-reported attempt outcome">{values.map(v=><button key={v} aria-pressed={outcome===v} onClick={()=>onChange(v)}><span className="choice-radio" aria-hidden="true"/>{reviewRules[v].label}</button>)}</div>
}
export function ReviewResult({outcome}:{outcome:Outcome}) {
 const rule=reviewRules[outcome]
 return <div className="review-result" aria-live="polite"><span>Suggested next review</span><strong>In about {rule.days} {rule.days===1?'day':'days'}</strong><p>{rule.explanation}</p></div>
}
export default function Attempt({question,existing,onSave,onClose}:{question:Question;existing?:AttemptData;onSave:(a:AttemptData)=>void;onClose:()=>void}) {
 const [outcome,setOutcome]=useState<Outcome>(existing?.outcome??'hints')
 const [note,setNote]=useState(existing?.note??'')
 return <Modal title={question.title} id="attempt-title" onClose={onClose}><p>{question.prompt}</p><p className="ui-disclaimer">Original sample exercise. Record your own result; this is not a verified coding-platform submission.</p><OutcomeControl outcome={outcome} onChange={setOutcome}/><label>Mistake note<textarea maxLength={500} value={note} onChange={e=>setNote(e.target.value)} placeholder="What will you notice next time?"/></label><ReviewResult outcome={outcome}/><button className="ui-button" onClick={()=>onSave({outcome,note})}>Save demo attempt</button><p className="ui-disclaimer">Demo state stays in this tab and resets on refresh. No account, remote storage or actual reminder is created.</p></Modal>
}

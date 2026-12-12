import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { generalQuestionCatalog } from './companies/companyCatalog'
import { studentName } from './companies/AccountMenu'
import { currentStudent, account, importGuestProgress, useSyncStatus } from './sheet/studyStorage'
import { latestAttempt, readStudyState, recordAttempt, writeAttempt, writeBookmark } from './sheet/studyState'
import { localDateKey } from './sheet/completionDates'
import { useCompletionProgress } from './sheet/useCompletionProgress'
import AttemptDialog from './sheet/AttemptDialog'
import PracticeCalendar from './sheet/PracticeCalendar'
import { curriculum, isAzSheetTopic } from './sheet/curriculum'
import './dashboard.css'

const topics = new Set(curriculum.filter(isAzSheetTopic).map(t=>t.id))
const questions = generalQuestionCatalog.filter(q=>topics.has(q.topicId))
const tabs = ['Due now','Upcoming','Bookmarks','Notes']

export default function Dashboard({checkout=false}:{checkout?:boolean}) {
 if (checkout) return <main className="student pay">
  <section><small>PLACEMENTSHEET PREMIUM</small><h1>One month of Premium</h1>
  <p>Full access to all nine company catalogs. Track each solve alongside your free DSA sheet.</p>
  <div className="bill"><span>Planned regular price</span><s>₹199</s></div>
  <div className="bill"><span>Launch discount</span><span>−₹150</span></div>
  <div className="bill"><strong>Total for one month</strong><strong>₹49</strong></div>
  <p>One payment. No auto-renewal.</p>
  <button disabled>Pay ₹49 · Coming soon</button>
  <p>Checkout is unavailable. No payment will be taken.</p>
  <Link to="/sheet">Continue with the free sheet →</Link></section></main>
 return <Progress/>
}
function load() {
 try {return readStudyState()} catch {return null}
}
function Progress() {
 const [study,setStudy] = useState(load)
 const {completed,setCompletion,saveError}=useCompletionProgress()
 const status=useSyncStatus()
 const [imported,setImported]=useState<number>()
 const [tab,setTab]=useState(0)
 const [selected,select]=useState<typeof questions[number]>()
 const [error,setError]=useState('')
 const [today,setToday]=useState(localDateKey())
 useEffect(()=>{
  const refresh=()=>setStudy(load())
  const timer=setInterval(()=>setToday(localDateKey()),60000)
  window.addEventListener('storage',refresh)
  return ()=>{window.removeEventListener('storage',refresh);clearInterval(timer)}
 },[])
 if (!study) return <main className="student" role="alert">Your saved data could not be read. Keep your browser data intact and retry.</main>
 const rows=generalQuestionCatalog.map(q=>({q,problem:study.problems[q.id],last:latestAttempt(study.problems[q.id])}))
 const groups=[rows.filter(r=>r.last && r.last.reviewDate<=today),rows.filter(r=>r.last && r.last.reviewDate>today),rows.filter(r=>r.problem?.bookmarked),rows.filter(r=>r.last?.note)]
 const visible=groups[tab].sort((a,b)=>(a.last?.reviewDate??'~').localeCompare(b.last?.reviewDate??'~'))
 const count=questions.filter(q=>completed.has(q.id)).length
 function save(fn:()=>void) {
  try {fn();setStudy(readStudyState());setError('');select(undefined)}
  catch {setError('Unable to save. Check browser storage and try again.')}
 }
 return <main className="student">
  <div className="bill"><div><small>{account?'MY ACCOUNT':'GUEST'} · {status}</small><h1>Study dashboard</h1></div>
  {currentStudent&&<strong style={{overflowWrap:'anywhere',maxWidth:'100%'}}>{studentName(currentStudent)}</strong>}</div>
  {account && <details><summary>Bring over guest work from this browser</summary><p>Only import if this is your own device. This copies missing checkmarks, attempts and bookmarks to your account, including notes.</p><button disabled={status!=='Synced'} onClick={()=>setImported(importGuestProgress())}>Import guest work</button>{imported!==undefined&&<p role="status">{imported} entries copied</p>}</details>}
  <div className="student-grid"><div>
   <section><div className="bill"><strong>DSA sheet</strong><span>{count} / {questions.length} completed</span></div>
    <progress value={count} max={questions.length} aria-label="DSA progress"/>
    <Link to="/sheet">Continue practice →</Link></section>
   <section><h2>Revision</h2>
    <div className="student-tabs">{tabs.map((label,i)=><button key={label} aria-pressed={tab===i} onClick={()=>setTab(i)}>{label} · {groups[i].length}</button>)}</div>
    {(error||saveError)&&<p role="alert">{error||'Progress could not be saved.'}</p>}
    {!visible.length&&<p>{['Nothing due. Record an attempt on the sheet to schedule a review.','No upcoming reviews yet.','Bookmark problems on the sheet to see them here.','Add a mistake note when you record an attempt.'][tab]}</p>}
    {visible.map(({q,problem,last})=><article key={q.id}><small>{q.topic} {last && ' · Review '+last.reviewDate}</small>
     <h3>{q.title}</h3>{last?.note&&<p>{last.note}</p>}
     {q.platformLinks.map(link=><a key={link.url} href={link.url} target="_blank" rel="noreferrer">{link.platform} ↗ </a>)}
     <button onClick={()=>select(q)}>Record attempt</button>
     {problem.bookmarked&&<button onClick={()=>save(()=>writeBookmark(q.id,false))}>Remove bookmark</button>}
    </article>)}</section></div>
   <aside><PracticeCalendar completions={completed}/><section><h2>Company practice</h2><p>Explore all nine Premium catalogs.</p><Link to="/checkout">View ₹49 offer →</Link></section></aside>
  </div>
  {selected&&<AttemptDialog title={selected.title} existing={latestAttempt(study.problems[selected.id])} onClose={()=>select(undefined)} onSave={input=>save(()=>{
   const next=recordAttempt(readStudyState(),selected.id,input)
   writeAttempt(selected.id,latestAttempt(next.problems[selected.id])!)
   if(input.outcome==='independent')setCompletion(selected.id,true)
  })}/>}
 </main>
}

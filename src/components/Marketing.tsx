import { useState } from 'react'
import { ArrowUpRight, Check, Plus } from 'lucide-react'
import type { Outcome } from '../data'
import { OutcomeControl, ReviewResult } from './Attempt'
import Modal from './Modal'

export function Revision() {
 const [outcome,setOutcome]=useState<Outcome>('hints')
 return <section className="revision-section wrap" aria-labelledby="revision-title"><div className="revision-preview" data-ui="revision-outcome" data-reveal="settle"><p className="ui-muted">Try a revision outcome</p><h3>How did that attempt go?</h3><OutcomeControl outcome={outcome} onChange={setOutcome}/><ReviewResult outcome={outcome}/><p className="ui-disclaimer">Proposed starting intervals, not a learning guarantee. No reminder is scheduled in this preview.</p></div><div className="revision-copy"><h2 id="revision-title" data-reveal="rise">Make it stick.</h2><p data-reveal="rise">Solved once isn’t the finish line. Record what clicked, note what didn’t, and leave yourself a reason to return.</p><p className="secondary-copy">Independent solve, a little help, or a fresh try tomorrow. Your progress should reflect what actually happened.</p><a className="text-link" href="#practice">Try recording an attempt <ArrowUpRight size={16}/></a></div></section>
}

const features=[
 ['A–Z topic roadmap','Explore 491 questions across 23 topics, from foundations to graphs and dynamic programming. The free sheet is ready to use.'],
 ['Company-specific preparation','Prepare with a destination in mind. Planned company paths bring focused problem collections and relevant patterns into one place.'],
 ['Multi-company overlap','Target more than one company and find the questions and patterns your preparation paths share.'],
 ['Deadline-aware planning','Shape your study plan around an interview date and the time you can actually set aside.'],
 ['Revision & recall','Return to important problems, revisit your mistake notes, and build confidence beyond the first solve.'],
 ['Weak-pattern focus','Put the topics you find difficult back into the daily queue, with a reason for each recommendation.'],
 ['Missed-day rescheduling','Rebalance unfinished work inside your available time. No mountain of overdue tasks, no auto-completing skipped problems.'],
 ['Weekly preparation summaries','See attempts, independent solves and revisions together. No invented job-readiness scores.'],
 ['Notes you own','Keep short mistake notes beside a question. Paid access ending should not take your own notes away.'],
 ['Progress export & deletion','Take your preparation history with you and stay in control of the data you choose to keep.'],
]
const roadmapTopics=['Fundamentals','Arrays & hashing','Strings','Two pointers','Sliding window','Binary search','Linked lists','Stacks & queues','Recursion','Trees & heaps','Graphs','Dynamic programming']
export function Capabilities() {
 return <section className="capabilities wrap section" aria-labelledby="features-title"><div className="section-head"><h2 id="features-title" data-reveal="rise">Everything you need.<br/>Room to grow.</h2><p data-reveal="rise">Practice is only part of preparation.<span className="secondary-copy">The free DSA sheet is available now. Company paths, saved schedules and weekly summaries are on the roadmap.</span></p></div><div className="feature-list">{features.map(([title,body])=><div className="feature-item" data-reveal="rise" key={title}><h3>{title}</h3><p>{body}</p></div>)}</div><div className="topic-ribbon" aria-label="Planned A to Z roadmap topics">{roadmapTopics.map(t=><span key={t}>{t}</span>)}</div></section>
}

export function Pricing() {
 const [open,setOpen]=useState(false)
 return <section className="light-field pricing-field" id="pricing" aria-labelledby="pricing-title"><div className="pricing-section wrap"><div className="pricing-intro"><h2 id="pricing-title" data-reveal="rise">Serious prep.<br/>Small price.</h2><p data-reveal="rise">The sheet starts free. The planned membership is about knowing what comes next.</p><div className="free-note"><h3>Your first step is free</h3><p>Start the 491-question DSA collection and keep track of every small win. No account required.</p><a href="/sheet">Open the free sheet <ArrowUpRight size={16}/></a></div></div><div className="price-column" data-reveal="settle"><p className="price"><span>₹</span>99<small>/ month</small></p><p className="price-status">Planned founding membership. Proposed launch price; not available for purchase yet.</p><ul className="price-includes">{['Saved personalised daily queue','Revision scheduling & weak-pattern focus','Missed-day rescheduling','Detailed weekly preparation summaries','Permitted company-track combinations'].map(s=><li key={s}><Check size={17} aria-hidden="true"/>{s}</li>)}</ul><button className="button" onClick={()=>setOpen(true)}>View membership details <ArrowUpRight size={17}/></button><p className="price-footnote">No checkout. No charges. No placement guarantees.</p></div></div>{open&&<Modal title="The planned founding plan" id="membership-title" onClose={()=>setOpen(false)}><p>₹99/month is a proposed founding price, not a live subscription or a validated offer.</p><p>Payments are not open. This preview will not collect your email, create an account or charge you.</p><ul><li>The proposed membership saves your availability, practice queue and revision history.</li><li>Company tracks will be offered only after content and company-question claims are approved.</li><li>Personal notes and progress should remain readable and exportable after membership expires.</li></ul><p>Exact renewal, cancellation, privacy and support terms must be agreed before a paid launch.</p><a className="ui-button" href="#practice" onClick={()=>setOpen(false)}>Back to the free preview</a></Modal>}</section>
}

const faqs=[
 ['Is Loopwise ready to use?','You can use the free DSA sheet now, with progress saved in this browser. Company paths, personalised schedules and paid membership are planned. The interactive examples on this page let you explore how they will work.'],
 ['Where do the questions come from?','The free DSA sheet brings together 491 questions across 23 topics with external practice links. The eight exercises in the landing-page demo are original samples. Company-specific collections are still planned.'],
 ['Are the company tags verified?','Not in this preview. Company routes are illustrative, and company-question claims must be sourced and reviewed before publication. Names describe possible preparation destinations, not endorsements or guaranteed interview questions.'],
 ['How is progress tracked?','You report whether you solved a problem independently, used hints or could not solve it. The preview keeps your attempt and note only in the current tab; refreshing clears them. There is no automatic LeetCode verification or synchronisation.'],
 ['What will the paid plan add?','The proposed ₹99/month membership adds a saved daily plan, revision scheduling, weak-topic focus, missed-day adjustments and weekly summaries. The free sheet is not intended to disappear behind a paywall.'],
 ['Will this guarantee an interview or a job?','No. Loopwise is a preparation companion. It cannot promise an interview, a salary, a placement or which questions a company will ask. Your own practice and the hiring process still determine the outcome.'],
]
export function FAQ() {
 const [active,setActive]=useState<number|null>(0)
 return <section className="faq-section wrap" aria-labelledby="faq-title"><div className="faq-heading"><h2 id="faq-title" data-reveal="rise">A few good<br/>questions.</h2><p data-reveal="rise">What’s working, what’s planned, and what we won’t pretend.</p></div><div className="faq-list">{faqs.map(([q,a],i)=><div className="faq-item" key={q}><button aria-expanded={active===i} aria-controls={`faq-answer-${i}`} id={`faq-question-${i}`} onClick={()=>setActive(active===i?null:i)}>{q}<Plus size={18} aria-hidden="true"/></button><div className="faq-answer" id={`faq-answer-${i}`} role="region" aria-labelledby={`faq-question-${i}`} hidden={active!==i}>{a}</div></div>)}</div></section>
}

export function Closing() {
 return <section className="closing-field" aria-labelledby="closing-title"><div className="closing-section wrap"><div><h2 id="closing-title" data-reveal="rise">Your next chapter?<br/>It starts with one problem.</h2><p>One question, one reflection, one next step.</p></div><a className="button" href="/sheet">Start learning for free <ArrowUpRight size={18}/></a></div></section>
}
export function Footer() {
 return <footer className="site-footer wrap"><div className="footer-top"><p>A clearer path through interview prep.<br/>Built around the practice you return to.</p><nav aria-label="Footer navigation"><a href="#practice">Practice</a><a href="#companies">Company prep</a><a href="#pricing">Pricing</a></nav></div><p className="footer-wordmark" aria-label="Loopwise">loopwise.</p><div className="footer-bottom"><span>Loopwise is a working product name. Local preview, not a public launch.</span><span>Company routes are illustrative. No affiliation or endorsement.</span></div></footer>
}

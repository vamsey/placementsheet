import AccountMenu from './AccountMenu'
import { useState } from 'react'
import { ArrowLeft, RotateCcw, Search, SlidersHorizontal } from 'lucide-react'
import { Link, useParams } from 'react-router'
import Brand from '../../components/Brand'
import CompanyMark from '../../components/CompanyMark'
import type { CompanyCatalogEntry, Difficulty } from '../../domain/types'
import { companyCatalog, getCompanyBySlug } from './companyCatalog'
import { companyProgress } from './companyProgress'
import { useCompletionProgress } from '../sheet/useCompletionProgress'
import './companies.css'

const difficultyOrder: Record<Difficulty, number> = { Easy: 0, Medium: 1, Hard: 2 }

type CompanyPageProps = { catalog?: CompanyCatalogEntry[]; unlock?:()=>void }

export default function CompanyPage({ catalog = companyCatalog, unlock }: CompanyPageProps) {

 const { slug } = useParams<{ slug: string }>()
 const company = getCompanyBySlug(catalog, slug)
 const { completed, saveError, setCompletion } = useCompletionProgress()
 const completedIds = new Set(completed.keys())

 if (!company) return <div className="company-pages-app"><header className="company-pages-header"><Link to="/" aria-label="PlacementSheet home"><Brand /></Link><AccountMenu/></header><main className="company-pages-main company-not-found"><h1>Company page not found</h1><p>This company preparation page is not available.</p><Link to="/companies"><ArrowLeft size={16} aria-hidden="true"/>Browse all companies</Link></main></div>

 const count = company.questions.length
 const progress = companyProgress(company.questions, completedIds)

 return <div className="company-pages-app company-detail-page">
  <a className="skip-link" href="#company-main">Skip to company details</a>
  <header className="company-pages-header">
   <Link to="/" aria-label="PlacementSheet home"><Brand /></Link>
   <nav aria-label="Company preparation navigation"><Link to="/sheet">Free DSA sheet</Link><Link to="/companies">All companies</Link></nav>
  <AccountMenu/></header>
  <main id="company-main" className="company-pages-main">
   <Link className="company-back-link" to="/companies"><ArrowLeft size={15} aria-hidden="true"/>All companies</Link>
   <div className="company-detail-layout">
    <section className="company-detail-hero" aria-labelledby="company-title">
     <CompanyMark className="company-detail-mark" id={company.id} />
     <h1 id="company-title">{company.name} DSA questions</h1>
     <p className="company-free-badge">{unlock?'Free preview':'Premium active'}</p>
     <p className="company-detail-count">{count.toLocaleString('en-IN')} {count === 1 ? 'practice question' : 'practice questions'}</p>
     <p className="company-detail-note">Curated by PlacementSheet using third-party company question lists.</p>
     <div className="company-progress-card">
      <div><span>Your progress</span><strong>{progress.percent}%</strong></div>
      <progress aria-label={`${company.name} question progress`} max={Math.max(progress.total, 1)} value={progress.completed} aria-valuetext={`${progress.completed} of ${progress.total} complete`}/>
      <p>{progress.completed} of {progress.total} complete</p>
     </div>
    </section>
    <div>
     {saveError && <p role="alert" className="company-empty">Your latest changes could not be saved. Check browser storage and try again.</p>}
     {unlock&&<div className="preview-offer"><div><strong>Try {count} questions for free</strong><p>Premium unlocks all {company.questionCount?.toLocaleString('en-IN')} {company.name} questions and every other catalog.</p></div><button onClick={unlock}>Unlock all questions</button></div>}
     <CompanyQuestions key={company.id} company={company} completedIds={completedIds} setCompletion={setCompletion} />
    </div>
   </div>
  </main>
 </div>
}

type PackItem = CompanyCatalogEntry['questions'][number] & {topics?:string[]; scores?:Record<string,number>}
const periods=[['all','All time'],['30d','Last 30 days'],['3m','Last 3 months'],['6m','Last 6 months'],['older','Over 6 months ago']]

function CompanyQuestions({ company, completedIds, setCompletion }: { company: CompanyCatalogEntry; completedIds: Set<string>; setCompletion: (id: string, checked: boolean) => void }) {
 const [period,setPeriod]=useState('all')
 const [limit,setLimit]=useState(100)
 const score=(question:PackItem)=>question.scores?.[period]
 const tags=(question:PackItem)=>question.topics??[question.topic]
 const [query, setQuery] = useState('')
 const [topic, setTopic] = useState('')
 const [difficulty, setDifficulty] = useState('')
 const [sort, setSort] = useState('')
 const [status, setStatus] = useState('')
 const [expanded,setExpanded]=useState(false)
 const filterCount=[period!=='all',topic,difficulty,sort,status].filter(Boolean).length
 const needle = query.trim().toLowerCase()
 const topics = [...new Set(company.questions.flatMap(tags))].sort()
 const visible = company.questions.filter(question => {
  return (period==='all'||score(question)!=null) && (!needle || [question.title, question.topic, question.pattern].some(part => part.toLowerCase().includes(needle))) &&
   (!topic || tags(question).includes(topic)) && (!difficulty || question.difficulty === difficulty) &&
   (!status || (status === 'complete' ? completedIds.has(question.id) : !completedIds.has(question.id)))
 })
 if (sort==='') visible.sort((a,b)=>(score(b)??-1)-(score(a)??-1))
 if (sort === 'difficulty') visible.sort((left, right) => difficultyOrder[left.difficulty] - difficultyOrder[right.difficulty])
 if (sort === 'title') visible.sort((left, right) => left.title.localeCompare(right.title))
 const reset = () => { setPeriod('all'); setLimit(100); setQuery(''); setTopic(''); setDifficulty(''); setSort(''); setStatus('') }

 return <div className="company-catalog-panel">
   <section id="pack-filters" className={'company-filters'+(expanded?' expanded':'')} onChange={()=>setLimit(100)} aria-label={`Filter ${company.name} questions`}>
    <label className="company-catalog-search"><Search size={16} aria-hidden="true" /><input type="search" aria-label="Search questions" placeholder="Search questions" value={query} onChange={event => setQuery(event.target.value)} /></label>
    <button type="button" aria-expanded={expanded} aria-controls="pack-filters" className="pack-toggle" onClick={()=>setExpanded(open=>!open)}><SlidersHorizontal size={16}/>{expanded?'Hide':'Filters'}{filterCount?' ('+filterCount+')':''}</button>
    <label>Time range<select aria-label="Time range" value={period} onChange={event=>setPeriod(event.target.value)}>{periods.map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
    <label>Topic<select aria-label="Topic" value={topic} onChange={event => setTopic(event.target.value)}><option value="">All topics</option>{topics.map(value => <option key={value}>{value}</option>)}</select></label>
    <label>Difficulty<select aria-label="Difficulty" value={difficulty} onChange={event => setDifficulty(event.target.value)}><option value="">All difficulties</option>{['Easy', 'Medium', 'Hard'].map(value => <option key={value}>{value}</option>)}</select></label>
    <label>Order<select aria-label="Order" value={sort} onChange={event => setSort(event.target.value)}><option value="">Highest frequency</option><option value="original">Original order</option><option value="difficulty">Easiest first</option><option value="title">Title A to Z</option></select></label>
    <label>Status<select aria-label="Status" value={status} onChange={event => setStatus(event.target.value)}><option value="">All questions</option><option value="complete">Completed</option><option value="incomplete">Not completed</option></select></label>
    <button onClick={reset}><RotateCcw size={14} aria-hidden="true"/>Reset filters</button>
   </section>
   <details className="pack-source"><summary>About frequency and time ranges</summary><p className="company-preview-note">Time ranges refer to the <a href="https://github.com/liquidslr/leetcode-company-wise-problems" target="_blank" rel="noopener noreferrer">source dataset</a>. Frequency is a relative score out of 100. A dash means no score was reported.</p></details>
   <div className="company-results-heading"><h2>Practice questions</h2><p role="status">Showing {Math.min(limit,visible.length)} of {visible.length.toLocaleString('en-IN')}</p></div>
   {!company.questions.length ? <div className="company-empty"><h2>No practice questions yet</h2><p>This pack will appear here when its study sequence is ready.</p></div> : !visible.length ? <div className="company-empty"><h2>{period!=='all'&&!company.questions.some(q=>score(q)!=null)?'No questions were reported for this period.':'No questions match'}</h2><p>Try clearing one or more filters.</p><button onClick={reset}>Reset filters</button></div> : <ol className="company-question-list">
    {visible.slice(0,limit).map(question => {
     const complete = completedIds.has(question.id)
     return <li key={question.id} className={complete ? 'is-complete' : ''}>
      <input type="checkbox" className="company-question-check" aria-label={`Mark ${question.title} complete`} checked={complete} onChange={event => setCompletion(question.id, event.target.checked)} />
      <div className="company-question-copy"><h3>{question.title}</h3><p>{[question.topic,question.pattern].filter(Boolean).join(' · ')}</p></div>
      <span className="pack-frequency" title="Relative frequency in this period">
       <span>Freq. {score(question)??'—'}</span>
       <i aria-hidden="true"><b style={{width:(score(question)??0)+'%'}}/></i>
      </span>
      <span className={`sheet-difficulty ${question.difficulty.toLowerCase()}`}>{question.difficulty}</span>
      <div className="company-question-links">
       {question.platformLinks.map(link => {
        const leetcode = link.platform === 'leetcode'
        const name = leetcode ? 'LeetCode' : 'GeeksforGeeks'
        return <a key={link.platform} href={link.url} target="_blank" rel="noopener noreferrer"
         title={'Open on ' + name} aria-label={name + ': ' + question.title}>
         <img src={leetcode ? '/platforms/leetcode.png' : '/platforms/geeksforgeeks.svg'} width="22" height="22" alt="" />
        </a>
       })}
      </div>
     </li>
    })}
   </ol>}
   {visible.length>limit&&<button className="pack-more" onClick={()=>setLimit(n=>n+100)}>Show {Math.min(100,visible.length-limit)} more questions</button>}
 </div>
}

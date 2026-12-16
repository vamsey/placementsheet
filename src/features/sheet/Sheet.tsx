import AccountMenu from '../companies/AccountMenu'
import { account, useSyncStatus } from './studyStorage'
import { useEffect, useId, useMemo, useState } from 'react'
import { ArrowRight, ArrowUpRight, Bookmark, BookmarkCheck, ChevronDown, ChevronRight, Info, Moon, RotateCcw, Search, Sun } from 'lucide-react'
import Brand from '../../components/Brand'
import CompanyPanel from './CompanyPanel'
import PracticeCalendar from './PracticeCalendar'
import { localDateKey } from './completionDates'
import { useCompletionProgress } from './useCompletionProgress'
import { companyCollections } from './companies'
import { adminCompanyName } from '../../data/companyRegistry'
import { companyCatalog } from '../companies/companyCatalog'
import { buildCurriculum, readQuestions } from '../admin/questions'
import { difficultyOf, difficultyDetails, type Difficulty } from './difficulty'
import AttemptDialog from './AttemptDialog'
import MistakeNotebook from './MistakeNotebook'
import { emptyStudyState, isDue, latestAttempt, readStudyState, recordAttempt, isStudyStorageKey, writeBookmark, writeAttempt, type StudyState } from './studyState'
import { isAzSheetTopic } from './curriculum'
import './sheet.css'

const difficulties: Difficulty[] = ['Easy', 'Medium', 'Hard']
type SheetItem = ReturnType<typeof buildCurriculum>[number]['groups'][number]['items'][number]

const platformLogos = { lc: '/platforms/leetcode.png', gfg: '/platforms/geeksforgeeks.svg' }

const themeKey = 'placementsheet-theme'
const resumeKey = () => account + 'placementsheet-resume-question'

function readPreference(key: string) {
 try { return localStorage.getItem(key) } catch { return null }
}

function savePreference(key: string, value: string) {
 try { localStorage.setItem(key, value) } catch { /* The current session can still use the control. */ }
}

function attemptLabel(outcome?: string): string {
 if (outcome === 'independent') return 'Solved independently'
 if (outcome === 'hints') return 'Needs work'
 if (outcome === 'retry') return 'Retry needed'
 return ''
}

export default function Sheet() {
 const status = useSyncStatus()
 const [loaded] = useState(() => { try { return { rows: readQuestions(), error: '' } } catch { return { rows: [], error: 'Custom questions could not be loaded. Open the admin panel to review your saved data.' } } })
 const [studyLoaded] = useState(() => { try { return { state: readStudyState(), error: '' } } catch (error) { return { state: emptyStudyState(), error: error instanceof Error ? error.message : 'Your study data could not be loaded.' } } })
 const sections = useMemo(() => buildCurriculum(loaded.rows.map(row => ({ ...row, companies: row.companies.map(adminCompanyName) }))).filter(isAzSheetTopic), [loaded.rows])
 const practiceItems = sections.flatMap(section => section.groups.flatMap(group => group.items))
 const difficultyCounts = Object.fromEntries(difficulties.map(level => [level, practiceItems.filter(item => difficultyOf(item) === level).length]))
 const disclosureIds = sections.flatMap(section => [section.id, ...section.groups.map(group => group.id)])
 const taggedCompanies = new Map(practiceItems.flatMap(item => item.companies).map(name => [name.toLowerCase(), name]))
 const companies = [...new Map([...companyCollections.map(company => [company.name.toLowerCase(), company.name] as const), ...taggedCompanies]).values()]
 const sidebarCollections = companies.map(name => {
  const uploaded = companyCatalog.find(entry => entry.name === name)
  const base = { id: uploaded?.id ?? name, name }
  if (uploaded) {
   return { ...base, questionIds: [], questionCount: uploaded.questionCount, href: `/companies/${uploaded.slug}` }
  }
  const localIds = practiceItems.filter(item => item.companies.some(tag => tag.toLowerCase() === name.toLowerCase())).map(item => item.id)
  return { ...base, questionIds: localIds }
 })
 const [dark, setDark] = useState(() => readPreference(themeKey) === 'dark')
 const [resumeId, setResumeId] = useState(() => readPreference(resumeKey()))
 const [pendingQuestion, setPendingQuestion] = useState<string | null>(null)
 const [company, setCompany] = useState('')
 const { completed, saveError, setCompletion } = useCompletionProgress()
 const [topic, setTopic] = useState('')
 const [provider, setProvider] = useState('')
 const [difficulty, setDifficulty] = useState('')
 const [query, setQuery] = useState('')
 const [studyStatus, setStudyStatus] = useState('')
 const [study, setStudy] = useState<StudyState>(studyLoaded.state)
 const [studyError, setStudyError] = useState(studyLoaded.error)
 const [selected, setSelected] = useState<SheetItem | null>(null)
 const [hideCompleted, setHideCompleted] = useState(false)
 const [expanded, setExpanded] = useState<Set<string>>(() => new Set())
 const donePractice = practiceItems.filter(item => completed.has(item.id)).length
 const needle = query.trim().toLowerCase()
 const today = localDateKey()
 const matchesStudyStatus = (item: SheetItem) => {
  const activity = study.problems[item.id]
  const latest = latestAttempt(activity)
  if (studyStatus === 'bookmarked') return !!activity?.bookmarked
  if (studyStatus === 'due') return isDue(activity, today)
  if (studyStatus === 'needs-work') return !!latest && latest.outcome !== 'independent'
  return true
 }
 const visible = sections.filter(section => !topic || section.id === topic).map(section => ({ ...section,
  groups: section.groups.map(group => ({ ...group, items: group.items.filter(item =>
   (!needle || [item.title, item.sourceText, item.notes, group.label, section.title, ...item.companies, ...item.tags].join(' ').toLowerCase().includes(needle)) && (!provider || item.provider === provider || item.additionalLinks.some(link => link.provider === provider)) && (!difficulty || difficultyOf(item) === difficulty) && (!company || item.companies.some(c => c.toLowerCase() === company.toLowerCase())) && (!hideCompleted || !completed.has(item.id)) && matchesStudyStatus(item)
  ) })).filter(group => group.items.length)
 })).filter(section => section.groups.length)
 const visibleCount = visible.reduce((total, section) => total + section.groups.reduce((n, group) => n + group.items.length, 0), 0)
 const bookmarkedCount = practiceItems.filter(item => study.problems[item.id]?.bookmarked).length
 const dueCount = practiceItems.filter(item => isDue(study.problems[item.id], today)).length
 const needsWorkCount = practiceItems.filter(item => { const latest = latestAttempt(study.problems[item.id]); return latest && latest.outcome !== 'independent' }).length

 useEffect(() => {
  if (!pendingQuestion) return
  const checkbox = document.getElementById(`done-${pendingQuestion}`)
  if (!checkbox) return
  checkbox.focus({ preventScroll: true })
  checkbox.scrollIntoView?.({ block: 'center' })
  setPendingQuestion(null)
 }, [pendingQuestion])

 useEffect(() => {
  function syncStudy(event: StorageEvent) {
   if (!isStudyStorageKey(event.key)) return
   try { setStudy(readStudyState()); setStudyError('') }
   catch (error) { setStudyError(error instanceof Error ? error.message : 'Your study data could not be loaded.') }
  }
  window.addEventListener('storage', syncStudy)
  return () => window.removeEventListener('storage', syncStudy)
 }, [])

 function rememberQuestion(id: string) {
  setResumeId(id)
  savePreference(resumeKey(), id)
 }

 function continuePractice() {
  const last = practiceItems.findIndex(item => item.id === resumeId)
  const ordered = last < 0 ? practiceItems : [...practiceItems.slice(last), ...practiceItems.slice(0, last)]
  const starter = practiceItems.find(item => item.link?.url === 'https://leetcode.com/problems/palindrome-number/')
  const next = (last < 0 && starter && !completed.has(starter.id) ? starter : undefined) ?? ordered.find(item => !completed.has(item.id)) ?? practiceItems[last] ?? practiceItems[0]
  const section = sections.find(entry => entry.groups.some(group => group.items.some(item => item.id === next?.id)))
  const group = section?.groups.find(entry => entry.items.some(item => item.id === next?.id))
  if (!next || !section || !group) return
  resetFilters()
  setExpanded(new Set([section.id, group.id]))
  setPendingQuestion(next.id)
 }

 function expandForFilter() { setExpanded(new Set(disclosureIds)) }
 function resetFilters() {
  setQuery('')
  setTopic('')
  setProvider('')
  setDifficulty('')
  setCompany('')
  setStudyStatus('')
  setHideCompleted(false)
  setExpanded(new Set())
 }
 function toggleExpanded(id: string) {
  setExpanded(previous => {
   const next = new Set(previous)
   if (next.has(id)) next.delete(id)
   else next.add(id)
   return next
  })
 }
 function changeStudy(save: (latest: StudyState) => void, onSave?: () => void) {
  try {
   save(readStudyState())
   setStudy(readStudyState())
   setStudyError('')
   onSave?.()
  } catch (error) {
   setStudyError(error instanceof Error ? error.message : 'Could not save your study data.')
  }
 }

 function bookmark(item: SheetItem) {
  changeStudy(latest => writeBookmark(item.id, !latest.problems[item.id]?.bookmarked))
 }

 function saveAttempt(item: SheetItem, input: Parameters<typeof recordAttempt>[2]) {
  changeStudy(latest => {
   const next = recordAttempt(latest, item.id, input)
   writeAttempt(item.id, latestAttempt(next.problems[item.id])!)
  }, () => {
   rememberQuestion(item.id)
   setSelected(null)
   if (input.outcome === 'independent') setCompletion(item.id, true)
  })
 }

 return <div className="sheet-app" data-theme={dark ? 'dark' : 'light'}>
  <a className="skip-link" href="#sheet-main">Skip to sheet</a>
  <header className="sheet-header">
   <a href="/" aria-label="PlacementSheet landing page"><Brand /></a>
   <nav aria-label="Learning navigation"><a href="/dashboard">Dashboard</a><a href="/sheet" aria-current="page">DSA collection</a><a href="/companies" className="sheet-company-nav">Companies <ArrowUpRight size={14}/></a></nav>
   <button className="sheet-theme" type="button" aria-label="Dark mode" aria-pressed={dark} onClick={() => {
    setDark(!dark)
    savePreference(themeKey, dark ? 'light' : 'dark')
   }}>{dark ? <Sun size={17} aria-hidden="true" /> : <Moon size={17} aria-hidden="true" />}</button>
   <AccountMenu login="/signin?from=sheet"/>
  </header>
  <main id="sheet-main" className="sheet-main">
   <div className="sheet-overview">
   <div className="sheet-intro">
    <h1>A–Z DSA sheet</h1>
    <p>One focused collection. From fundamentals to interview-ready patterns.</p>
    <p className="sheet-intro-meta">{practiceItems.length} questions · {sections.length} topics · Free</p>
    <button className="sheet-continue" onClick={continuePractice}>{resumeId ? 'Continue practice' : 'Start practice'} <ArrowRight size={16} aria-hidden="true" /></button>
   </div>

   <section className="sheet-progress" aria-label="Checklist progress">
    <div className="sheet-progress-caption"><span>Your progress</span><span className="sheet-storage-note">{status}</span></div>
    <div className="sheet-progress-line"><strong>{donePractice} of {practiceItems.length} questions complete</strong><span className="sheet-progress-percent">{donePractice > 0 && donePractice / practiceItems.length < .01 ? '<1' : Math.round(donePractice / practiceItems.length * 100)}<small>%</small></span></div>
    <progress aria-label="Practice checklist completion" max={practiceItems.length} value={donePractice} />
   </section>
   </div>
   {saveError && <p role="alert" className="sheet-alert">Could not save progress in this browser. Your changes remain in this tab, but may be lost on refresh. Allow browser storage and try again.</p>}
   {studyError && <p role="alert" className="sheet-alert">{studyError}</p>}
   {loaded.error && <p role="alert" className="sheet-alert">{loaded.error}</p>}

   <div className="sheet-workspace">
   <div className="sheet-collection">

   <section className="sheet-tools" aria-label="Sheet filters">
    <label className="sheet-search"><span className="sheet-search-field"><Search size={16} aria-hidden="true" /><input type="search" aria-label="Search questions" placeholder="Search title, pattern, company…" value={query} onChange={event => { setQuery(event.target.value); expandForFilter() }} /></span></label>
    <div className="sheet-controls">
     <div className="sheet-filter-chips">
      <details><summary>Topic{topic && <span className="sheet-filter-dot" />}<ChevronDown size={13} /></summary><div className="sheet-filter-popover"><label>Topic section<select aria-label="Topic section" value={topic} onChange={event => { setTopic(event.target.value); expandForFilter() }}><option value="">All topics</option>{sections.map((section, index) => <option key={section.id} value={section.id}>{index + 1}. {section.title}</option>)}</select></label></div></details>
      <details><summary>Difficulty{difficulty && <span className="sheet-filter-dot" />}<ChevronDown size={13} /></summary><div className="sheet-filter-popover"><label>Difficulty<select aria-label="Difficulty" value={difficulty} onChange={event => { setDifficulty(event.target.value); expandForFilter() }}><option value="">All difficulties</option>{difficulties.map(level => <option key={level} value={level}>{level} ({difficultyCounts[level]})</option>)}</select></label></div></details>
      {taggedCompanies.size > 0 && <details><summary>Company{company && <span className="sheet-filter-dot" />}<ChevronDown size={13} /></summary><div className="sheet-filter-popover"><label>Company<select aria-label="Company filter" value={company} onChange={event => { setCompany(event.target.value); expandForFilter() }}><option value="">All companies</option>{[...taggedCompanies.values()].map(name => <option key={name}>{name}</option>)}</select></label></div></details>}
      <details><summary>More{(provider || studyStatus) && <span className="sheet-filter-dot" />}<ChevronDown size={13} /></summary><div className="sheet-filter-popover">
       <label>Platform<select aria-label="Platform" value={provider} onChange={event => { setProvider(event.target.value); expandForFilter() }}><option value="">All destinations</option><option value="lc">LeetCode</option><option value="gfg">GeeksforGeeks</option></select></label>
       {(bookmarkedCount + dueCount + needsWorkCount > 0 || studyStatus) && <label>Study status<select aria-label="Study status" value={studyStatus} onChange={event => { setStudyStatus(event.target.value); expandForFilter() }}><option value="">All questions</option>{(bookmarkedCount > 0 || studyStatus === "bookmarked") && <option value="bookmarked">Bookmarked ({bookmarkedCount})</option>}{(dueCount > 0 || studyStatus === "due") && <option value="due">Due now ({dueCount})</option>}{(needsWorkCount > 0 || studyStatus === "needs-work") && <option value="needs-work">Needs work ({needsWorkCount})</option>}</select></label>}
      </div></details>
     </div>
     <label className="sheet-check"><input type="checkbox" checked={hideCompleted} onChange={event => setHideCompleted(event.target.checked)} />Hide completed</label>
     <button onClick={() => setExpanded(new Set(disclosureIds))}>Expand all</button>
     <button onClick={() => setExpanded(new Set())}>Collapse all</button>
     {(query || topic || provider || difficulty || company || studyStatus || hideCompleted) && <button onClick={resetFilters}>Reset filters</button>}
    </div>
   </section>

   <MistakeNotebook questions={practiceItems} study={study} onPractice={id => {
    const question = practiceItems.find(item => item.id === id)
    if (question) setSelected(question)
   }} />

   {(bookmarkedCount > 0 || dueCount > 0 || needsWorkCount > 0) && <section className="sheet-study-summary" aria-label="Your study queue">
    {bookmarkedCount > 0 && <button aria-pressed={studyStatus === 'bookmarked'} onClick={() => { setStudyStatus(studyStatus === 'bookmarked' ? '' : 'bookmarked'); expandForFilter() }}><Bookmark size={15} aria-hidden="true"/><span>Bookmarked</span><strong>{bookmarkedCount}</strong></button>}
    {dueCount > 0 && <button aria-pressed={studyStatus === 'due'} onClick={() => { setStudyStatus(studyStatus === 'due' ? '' : 'due'); expandForFilter() }}><RotateCcw size={15} aria-hidden="true"/><span>Due now</span><strong>{dueCount}</strong></button>}
    {needsWorkCount > 0 && <button aria-pressed={studyStatus === 'needs-work'} onClick={() => { setStudyStatus(studyStatus === 'needs-work' ? '' : 'needs-work'); expandForFilter() }}><span className="sheet-study-dot" aria-hidden="true"/><span>Needs work</span><strong>{needsWorkCount}</strong></button>}
   </section>}

   <div className="sheet-counts"><p>{practiceItems.length} questions · {sections.length} topics</p><p role="status" aria-live="polite">Showing {visibleCount} of {practiceItems.length} questions</p></div>
   {!visible.length && <div className="sheet-empty"><h2>No entries match your filters.</h2><p>Try another topic, destination or difficulty.</p></div>}

   {visible.length > 0 && <div className="sheet-topics">
   {visible.map(section => {
    const original = sections.find(item => item.id === section.id)!
    const originalItems = original.groups.flatMap(group => group.items)
    const sectionDone = originalItems.filter(item => completed.has(item.id)).length
    return <div key={section.id} id={`sheet-topic-${section.id}`} className="sheet-topic-anchor">
     <details className="sheet-section" open={expanded.has(section.id)}>
      <summary onClick={event => {
       event.preventDefault()
       toggleExpanded(section.id)
      }}>
       <ChevronRight className="sheet-chevron" aria-hidden="true" size={16} />
       <span className="sheet-section-title"><span>{section.title}</span></span>
       <progress className="sheet-topic-bar" aria-label={`${section.title} question progress`} max={originalItems.length} value={sectionDone} aria-valuetext={`${sectionDone} of ${originalItems.length} questions complete`} />
       <span className="sheet-section-total">{sectionDone}/{originalItems.length}</span>
      </summary>
      {expanded.has(section.id) && <div className="sheet-section-body">
       {section.groups.map(group => {
        const allGroupItems = original.groups.find(item => item.id === group.id)!.items
        const groupDone = allGroupItems.filter(item => completed.has(item.id)).length
        return <details key={group.id} className="sheet-subtopic" open={expanded.has(group.id)}>
        <summary data-subtopic={group.id} onClick={event => { event.preventDefault(); toggleExpanded(group.id) }}><ChevronRight className="sheet-chevron" aria-hidden="true" size={16} /><span>{group.label}</span><progress className="sheet-topic-bar" aria-label={`${section.title}: ${group.label} question progress`} max={allGroupItems.length} value={groupDone} /><span className="sheet-subtopic-total">{groupDone}/{allGroupItems.length}</span></summary>
        {expanded.has(group.id) && <div className="sheet-question-list">
         <div className="sheet-question-head" aria-hidden="true">
          <span>Status</span><span>Problem</span>
          <div className="sheet-action-columns"><span>Resource</span><span>Practice</span><span>Revision</span><span>Difficulty</span></div>
         </div>
         <ul>{group.items.map(item => {
         const activity = study.problems[item.id]
         const latest = latestAttempt(activity)
         const level = difficultyOf(item)
         const rating = difficultyDetails(item)
         return <li key={item.id} className={completed.has(item.id) ? 'sheet-item is-complete' : 'sheet-item'}>
         <span className="sheet-completion"><input type="checkbox" id={`done-${item.id}`} checked={completed.has(item.id)} aria-label={`Mark ${item.title} complete`} onChange={event => { rememberQuestion(item.id); setCompletion(item.id, event.target.checked) }} /><span aria-hidden="true" /></span>
         <div className="sheet-problem">
          <label htmlFor={`done-${item.id}`}><span>{item.title}</span>{item.importance > 0 && <small className="sheet-priority" aria-label={`Source priority ${item.importance}`}>{'★'.repeat(item.importance)}</small>}{latest && <small className={`sheet-attempt-status ${latest.outcome}`}>{attemptLabel(latest.outcome)}</small>}</label>
          {(item.companies.length > 0 || item.tags.length > 0 || item.notes) && <details className="sheet-problem-info">
           <summary aria-label={`Details for ${item.title}`} title="Problem details"><Info size={16} aria-hidden="true" /></summary>
           <div className="sheet-problem-metadata">{item.companies.length > 0 && <small className="sheet-company-tags">{item.companies.join(' · ')}</small>}{item.tags.length > 0 && <small className="sheet-company-tags">{item.tags.join(' · ')}</small>}{item.notes && <small className="sheet-company-tags">{item.notes}</small>}</div>
          </details>}
         </div>
         <div className="sheet-row-actions" role="group" aria-label={`Resources and actions for ${item.title}`}>
          <span className="sheet-action-cell" data-column="Resource">
           {item.youtube ? <a className="sheet-video-placeholder" aria-label={`Watch ${item.title} on YouTube`} title="Watch on YouTube" href={item.youtube} target="_blank" rel="noopener noreferrer"><img src="/platforms/youtube.svg" width="20" height="14" alt="" /></a> : <UpcomingVideo />}
          </span>
          <span className="sheet-action-cell sheet-practice-cell" data-column="Practice">
          {item.link && <a className={`sheet-provider ${item.provider}`} onClick={() => rememberQuestion(item.id)} href={item.link.url} target="_blank" rel="noopener noreferrer" title={item.link.kind === 'search' ? 'Search GeeksforGeeks' : item.provider === 'lc' ? 'Open on LeetCode' : 'Open on GeeksforGeeks'} aria-label={`${item.link.kind === 'search' ? 'Search GeeksforGeeks' : item.provider === 'lc' ? 'LeetCode' : 'GeeksforGeeks'}: ${item.title}`}><img src={item.provider === 'lc' ? platformLogos.lc : platformLogos.gfg} width="20" height="20" alt="" /></a>}
          {item.additionalLinks.map(link => <a key={link.provider} className="sheet-provider gfg" onClick={() => rememberQuestion(item.id)} href={link.url} target="_blank" rel="noopener noreferrer" title="Open on GeeksforGeeks" aria-label={`GeeksforGeeks: ${item.title}`}><img src={platformLogos.gfg} width="20" height="20" alt="" /></a>)}
           {!item.link && !item.additionalLinks.length && <span className="sheet-missing-practice" aria-label="No practice link">—</span>}
          </span>
          <span className="sheet-action-cell" data-column="Revision">
          <button className="sheet-provider sheet-personal-action" aria-label={activity?.bookmarked ? `Remove ${item.title} bookmark` : `Bookmark ${item.title}`} aria-pressed={!!activity?.bookmarked} title={activity?.bookmarked ? 'Remove bookmark' : 'Bookmark'} onClick={() => bookmark(item)}>{activity?.bookmarked ? <BookmarkCheck size={18} aria-hidden="true"/> : <Bookmark size={18} aria-hidden="true"/>}</button>
          <button className="sheet-provider sheet-personal-action log" aria-label={`Log attempt for ${item.title}`} title="Log attempt" onClick={() => setSelected(item)}><RotateCcw size={18} aria-hidden="true"/></button>
          </span>
          <span className="sheet-action-cell" data-column="Difficulty">
           <span className={`sheet-difficulty ${level.toLowerCase()}`} title={rating.source === 'Estimated' ? `Estimated: ${rating.rationale}` : `${rating.source}: ${rating.sourceDifficulty}`}>{level}{rating.source === 'Estimated' && <span className="sr-only"> (estimated)</span>}</span>
          </span>
         </div>
        </li>})}</ul></div>}
       </details>})}
      </div>}
     </details>
    </div>
   })}
   </div>}
   </div>
   <div className="sheet-sidebar">
    <CompanyPanel collections={sidebarCollections} onSelect={name => { setCompany(name); expandForFilter() }} />
    <PracticeCalendar completions={completed} />
   </div>
   </div>
   <footer className="sheet-footer"><span>{practiceItems.length} questions. Your pace.</span><p>Some GFG links open a search. Stars mark priority. Difficulty uses LeetCode and GFG ratings; GFG Basic maps to Easy. Some combined or constrained exercises use estimated ratings. Guest progress stays in this browser.</p></footer>
   {selected && <AttemptDialog title={selected.title} existing={latestAttempt(study.problems[selected.id])} onClose={() => setSelected(null)} onSave={input => saveAttempt(selected, input)} />}
  </main>
 </div>
}




function UpcomingVideo() {
 const tip = useId()
 const [show,setShow] = useState(false)
 const [tap,setTap] = useState(0)
 useEffect(()=>{
  if(!tap)return
  const timer=window.setTimeout(()=>setTap(0),1900)
  return ()=>window.clearTimeout(timer)
 },[tap])
 const close=()=>{setShow(false);setTap(0)}
 return <button type="button" className="sheet-video-placeholder upcoming-video"
  aria-label="YouTube resource coming soon" aria-describedby={show||tap?tip:undefined}
  onPointerEnter={event=>{if(event.pointerType==='mouse')setShow(true)}}
  onPointerLeave={event=>{if(event.pointerType==='mouse')close()}}
  onFocus={event=>{if(event.currentTarget.matches(':focus-visible'))setShow(true)}}
  onBlur={close} onKeyDown={event=>{if(event.key==='Escape')close()}}
  onClick={()=>setTap(n=>n+1)}>
  <img src="/platforms/youtube.svg" width="20" height="14" alt=""/>
  {(show||tap>0)&&<span id={tip} role="tooltip">Coming soon</span>}
 </button>
}

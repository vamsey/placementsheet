import { useState } from 'react'
import { ArrowUpRight, BookOpen, Download, FilePenLine, Plus, Search, Upload } from 'lucide-react'
import Brand from '../../components/Brand'
import { curriculum } from '../sheet/curriculum'
import QuestionForm from './QuestionForm'
import { blankQuestion, catalog, readQuestions, saveQuestion, importQuestions, type Question } from './questions'
import './admin.css'
import { companyRegistry } from '../../data/companyRegistry'
import { prepareQuestion,parseBackup } from './questions'
export type Workspace={rows:Question[];base:Record<string,string[]>;persist:(records:Question[])=>Promise<void>}

export default function Admin({workspace}:{workspace?:Workspace}={}) {
 const [busy,setBusy]=useState(false)
 const [company,setCompany]=useState('')
 const [loaded] = useState(() => { try { return { rows: workspace?.rows??readQuestions(), error: '' } } catch (e) { return { rows: [], error: (e as Error).message } } })
 const [saved, setSaved] = useState(loaded.rows)
 const [error, setError] = useState(loaded.error)
 const [message, setMessage] = useState('')
 const [editing, setEditing] = useState<Question | null>(null)
 const [dirty, setDirty] = useState(false)
 const [search, setSearch] = useState('')
 const [status, setStatus] = useState('')
 const [topic, setTopic] = useState('')
 const [page, setPage] = useState(0)
 const questions = catalog(saved).map(q=>workspace&&!saved.some(row=>row.id===q.id)?{...q,companies:companyRegistry.filter(c=>workspace.base[c.id]?.includes(q.id)).map(c=>c.name)}:q)
 const filtered = questions.filter(q => (!company||q.companies.some(tag=>tag.toLowerCase()===company)) && (!status || q.status === status) && (!topic || q.topicId === topic) && `${q.title} ${q.companies.join(' ')} ${q.tags.join(' ')}`.toLowerCase().includes(search.trim().toLowerCase()))
 const currentPage = Math.min(page, Math.max(0, Math.ceil(filtered.length / 20) - 1))
 function open(q: Question | null) {
  if (dirty && !window.confirm('Discard unsaved question changes?')) return
  setDirty(false); setEditing(q); setMessage('')
 }
 async function save(q: Question) {
  if(workspace){
   if(busy)return
   if(q.id&&q.status==='draft'&&questions.find(item=>item.id===q.id)?.status==='published'&&!window.confirm('Remove this question from the live sheet and all company catalogs? You can publish it again later.'))return
   setBusy(true)
   try{
    const row=prepareQuestion(q,saved)
    await workspace.persist([row])
    setSaved([...saved.filter(r=>r.id!==row.id),row])
    setDirty(false);setEditing(null);setError('')
    setMessage(row.status==='published'?'Published. Students will see this question on their next page load.':'Draft saved. This problem is hidden from the sheet and catalogs.')
   }catch(e){setError((e as Error).message)}
   finally{setBusy(false)}
   return
  }
  try { saveQuestion(q); setSaved(readQuestions()); setDirty(false); setEditing(null); setError(''); setMessage(q.status === 'published' ? 'Question published. It is now available in your DSA sheet on this browser.' : 'Draft saved. It is hidden from the DSA sheet.') }
  catch (e) { setError((e as Error).message) }
 }
 function download() {
  try {
   const blob = new Blob([JSON.stringify({ version: 1, questions: workspace?saved:readQuestions() }, null, 2)], { type: 'application/json' })
   const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = 'loopwise-questions.json'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000)
   setMessage('Question backup exported. Built-in questions are included only when you have edited them.')
  } catch (e) { setError((e as Error).message) }
 }
 async function upload(file?: File) {
  if (!file) return
  if (dirty && !window.confirm('Discard unsaved changes and import a backup?')) return
  if (!window.confirm('Import this question backup? Matching question IDs will be updated. Other questions will be kept.')) return
  try {
   if (file.size > 5_000_000) throw new Error('Backup must be under 5 MB.')
   setBusy(true)
   const text=await file.text()
   if(workspace){const {merged,imported}=parseBackup(text,saved);await workspace.persist(imported);setSaved(merged)}else {importQuestions(text);setSaved(readQuestions())}
   setDirty(false); setEditing(null); setError(''); setMessage('Backup imported. Questions are ready to manage.')
  } catch (e) { setError(`Import failed: ${(e as Error).message}`) } finally {setBusy(false)}
 }
 return <div className="admin-app">
  <a className="skip-link" href="#admin-main">Skip to question management</a>
  {!workspace&&<header className="admin-header"><a href="/" aria-label="PlacementSheet home"><Brand/></a><span className="admin-header-label">CONTENT STUDIO</span><a className="admin-view-site" href="/sheet">View DSA sheet <ArrowUpRight size={15}/></a></header>}
  <main id="admin-main" className="admin-main">
   <div className="admin-title-row"><div><p className="admin-eyebrow">YOUR COLLECTION, WELL CURATED</p><h1>Question manager<span>.</span></h1><p>Add the right problems. Build a better practice path.</p></div><button className="admin-button admin-primary" disabled={busy||!!loaded.error} onClick={() => open({ ...blankQuestion(), companies:company?[companyRegistry.find(c=>c.id===company)!.name]:[], status: 'published' })}><Plus size={17}/>Add question</button></div>
   {workspace?<p className="admin-local-notice">Shared library · Publishing updates the live sheet and selected catalogs. Switching an existing problem to draft removes it from both.</p>:<p className="admin-local-notice"><span className="admin-local-dot"/>Local workspace <span>Questions are saved in this browser. Export a backup to keep a copy. Shared publishing and admin sign-in are not connected.</span></p>}
   {error && <p role="alert" className="admin-error">{error}</p>}
   <p role="status" className={message ? 'admin-success' : 'sr-only'}>{message}</p>
   {busy&&<p className="admin-local-notice">Saving changes…</p>}
   <div inert={busy}>
   {editing ? <QuestionForm key={editing.id || 'new'} initial={editing} saved={saved} onSave={save} onCancel={() => open(null)} onDirty={setDirty}/> : <>
    <div className="admin-stats"><div><BookOpen size={19}/><strong>{questions.length}</strong><span>Total questions</span></div><div><span className="admin-stat-dot"/><strong>{questions.filter(q => q.status === 'published').length}</strong><span>Published</span></div><div><FilePenLine size={19}/><strong>{questions.filter(q => q.status === 'draft').length}</strong><span>Drafts</span></div><div><span className="admin-stat-dot blue"/><strong>{new Set(questions.filter(q => q.status === 'published').flatMap(q => q.companies.map(c => c.toLowerCase()))).size}</strong><span>Companies tagged</span></div></div>
    <section className="admin-library" aria-label="Question library"><div className="admin-library-heading"><div><h2>Question library</h2><p>Everything in your collection, in one place.</p></div><div className="admin-backup"><button className="admin-button" onClick={download}><Download size={15}/>Export</button><label className="admin-button admin-import"><Upload size={15}/>Import<input type="file" accept="application/json,.json" aria-label="Import question backup" disabled={!!loaded.error} onChange={e => { void upload(e.target.files?.[0]); e.target.value = '' }}/></label></div></div>
     {workspace&&<div className="studio-picks" aria-label="Company filter"><button aria-pressed={!company} onClick={()=>{setCompany('');setPage(0)}}>All companies</button>{companyRegistry.map(c=><button key={c.id} aria-pressed={company===c.id} onClick={()=>{setCompany(c.id);setPage(0)}}>{c.name} · {questions.filter(q=>q.status==='published'&&q.companies.some(tag=>tag.toLowerCase()===c.id)).length}</button>)}</div>}
     <div className="admin-filters"><label className="admin-search"><Search size={17}/><span className="sr-only">Search questions or companies</span><input type="search" placeholder="Search questions, companies or patterns…" value={search} onChange={e => { setSearch(e.target.value); setPage(0) }}/></label><label><span className="sr-only">Filter by topic</span><select value={topic} onChange={e => { setTopic(e.target.value); setPage(0) }}><option value="">All topics</option>{curriculum.map(t => <option key={t.id} value={t.id}>{t.title}</option>)}</select></label><label><span className="sr-only">Filter by visibility</span><select value={status} onChange={e => { setStatus(e.target.value); setPage(0) }}><option value="">All statuses</option><option value="published">Published</option><option value="draft">Draft</option></select></label></div>
     <div className="admin-table-scroll"><table className="admin-table"><caption className="sr-only">Manage practice questions</caption><thead><tr><th>Question</th><th>Companies</th><th>Difficulty</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>{filtered.slice(currentPage * 20, currentPage * 20 + 20).map(q => <tr key={q.id}><td><strong>{q.title}</strong><small>{curriculum.find(t => t.id === q.topicId)?.title} <span>· {q.leetcode && q.gfg ? 'LC + GFG' : q.leetcode ? 'LeetCode' : 'GFG'}</span></small></td><td><div className="admin-tags">{q.companies.length ? q.companies.slice(0, 2).map(c => <span key={c}>{c}</span>) : <span className="admin-untagged">Not tagged</span>}{q.companies.length > 2 && <span title={q.companies.slice(2).join(', ')}>+{q.companies.length - 2}</span>}</div></td><td><span className={`admin-level ${q.difficulty.toLowerCase()}`}>{q.difficulty}</span></td><td><span className={`admin-visibility ${q.status}`}>{q.status === 'draft' ? 'Draft' : 'Published'}</span></td><td><button className="admin-edit" aria-label={`Edit ${q.title}`} disabled={!!loaded.error} onClick={() => open(q)}><FilePenLine size={16}/><span>Edit</span></button></td></tr>)}</tbody></table></div>
     {!filtered.length && <div className="admin-empty"><Search size={25}/><h3>No questions found</h3><p>Try a different search, or add a question to your collection.</p><button className="admin-button" onClick={() => { setSearch(''); setTopic(''); setStatus('');setCompany('') }}>Clear filters</button></div>}
     <div className="admin-pagination"><span>{filtered.length ? currentPage * 20 + 1 : 0}–{Math.min(currentPage * 20 + 20, filtered.length)} of {filtered.length} questions</span><div><button className="admin-button" disabled={currentPage === 0} onClick={() => setPage(currentPage - 1)}>Previous</button><button className="admin-button" disabled={(currentPage + 1) * 20 >= filtered.length} onClick={() => setPage(currentPage + 1)}>Next</button></div></div>
    </section>
   </>}
   </div>
   <footer className="admin-footer">PlacementSheet content studio <span>Thoughtfully curated. Consistently practised.</span></footer>
  </main>
 </div>
}

import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { ArrowUpRight, Check, Save } from 'lucide-react'
import { curriculum } from '../sheet/curriculum'
import { companyCollections } from '../sheet/companies'
import { splitTags, validateQuestion, type Question } from './questions'

type Props = { initial: Question; saved: Question[]; onSave: (q: Question) => void; onCancel: () => void; onDirty: (dirty: boolean) => void }
export default function QuestionForm({ initial, saved, onSave, onCancel, onDirty }: Props) {
 const [q, setQ] = useState(initial)
 const [companies, setCompanies] = useState(initial.companies.join(', '))
 const [tags, setTags] = useState(initial.tags.join(', '))
 const [submitted, setSubmitted] = useState(false)
 const topic = curriculum.find(t => t.id === q.topicId)
 const candidate = { ...q, companies: splitTags(companies), tags: splitTags(tags) }
 const validation = validateQuestion(candidate, saved)
 const errors = submitted ? validation : {}
 const dirty = JSON.stringify(candidate) !== JSON.stringify(initial)
 useEffect(() => { onDirty(dirty) }, [dirty, onDirty])
 useEffect(() => {
  const warn = (event: BeforeUnloadEvent) => { if (dirty) event.preventDefault() }
  window.addEventListener('beforeunload', warn)
  return () => window.removeEventListener('beforeunload', warn)
 }, [dirty])
 function change<K extends keyof Question>(key: K, value: Question[K]) { setQ(current => ({ ...current, [key]: value })) }
 function submit(event: FormEvent<HTMLFormElement>) {
  event.preventDefault()
  const result = validation
  setSubmitted(true)
  if (Object.keys(result).length) { requestAnimationFrame(() => document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()); return }
  onSave(candidate)
 }
 const labels: Record<string, string> = { title: 'Question title *', topicId: 'Topic *', groupId: 'Subtopic *', difficulty: 'Difficulty *', leetcode: 'LeetCode link', gfg: 'GeeksforGeeks link', youtube: 'YouTube solution link', companies: 'Companies', notes: 'Practice notes' }
 const field = (key: string) => ({ 'aria-label': labels[key], 'aria-invalid': !!errors[key] || (key === 'leetcode' && !!errors.links), 'aria-describedby': errors[key] ? `error-${key}` : key === 'leetcode' && errors.links ? 'error-links' : undefined })
 const error = (key: string) => errors[key] && <span className="admin-field-error" id={`error-${key}`}>{errors[key]}</span>
 return <form className="admin-editor" onSubmit={submit} noValidate>
  <div className="admin-editor-heading"><div><p className="admin-eyebrow">QUESTION EDITOR</p><h2>{initial.id ? 'Edit question' : 'Add a question'}</h2></div><button type="button" className="admin-button" onClick={onCancel}>Cancel</button></div>
  <div className="admin-editor-grid"><div className="admin-fields">
   <section className="admin-card"><div className="admin-section-title"><span>01</span><div><h3>The essentials</h3><p>Give this question a place in the learning path.</p></div></div>
    <label>Question title *<input autoFocus value={q.title} maxLength={160} placeholder="e.g. Longest Palindromic Substring" {...field('title')} onChange={e => change('title', e.target.value)} />{error('title')}</label>
    <div className="admin-field-pair"><label>Topic *<select value={q.topicId} {...field('topicId')} onChange={e => { change('topicId', e.target.value); change('groupId', '') }}><option value="">Choose topic</option>{curriculum.map(t => <option key={t.id} value={t.id}>{t.title}</option>)}</select>{error('topicId')}</label>
    <label>Subtopic *<select value={q.groupId} disabled={!topic} {...field('groupId')} onChange={e => change('groupId', e.target.value)}><option value="">Choose subtopic</option>{topic?.groups.map(g => <option key={g.id} value={g.id}>{g.label}</option>)}</select>{error('groupId')}</label></div>
    <div className="admin-field-pair"><label>Difficulty *<select value={q.difficulty} {...field('difficulty')} onChange={e => change('difficulty', e.target.value as Question['difficulty'])}><option value="">Choose difficulty</option>{['Easy', 'Medium', 'Hard'].map(d => <option key={d}>{d}</option>)}</select>{error('difficulty')}</label>
    <label>Priority<select value={q.importance} onChange={e => change('importance', Number(e.target.value))}><option value={0}>Normal</option><option value={1}>1 star · Useful</option><option value={2}>2 stars · Important</option><option value={3}>3 stars · Must practise</option></select></label></div>
   </section>
   <section className="admin-card"><div className="admin-section-title"><span>02</span><div><h3>Practice destinations</h3><p>Add at least one direct problem link. Both are welcome.</p></div></div>
    {errors.links && <p className="admin-field-error" role="alert" id="error-links">{errors.links}</p>}
    <label>LeetCode link<input type="url" value={q.leetcode} maxLength={2048} placeholder="https://leetcode.com/problems/problem-name/" {...field('leetcode')} onChange={e => change('leetcode', e.target.value)} />{error('leetcode')}</label>
    <label>GeeksforGeeks link<input type="url" value={q.gfg} maxLength={2048} placeholder="https://www.geeksforgeeks.org/problems/problem-name/1" {...field('gfg')} onChange={e => change('gfg', e.target.value)} />{error('gfg')}</label>
    <label>YouTube solution link<input type="url" value={q.youtube} maxLength={2048} placeholder="https://www.youtube.com/watch?v=..." {...field('youtube')} onChange={e => change('youtube', e.target.value)} />{error('youtube')}</label>
    <p className="admin-hint">Optional. Add only a reviewed video that teaches this exact problem.</p>
    {initial.id && !initial.leetcode && !initial.gfg && <p className="admin-hint">This imported entry uses a search link. Add a direct problem link before saving your edit.</p>}
   </section>
   <section className="admin-card"><div className="admin-section-title"><span>03</span><div><h3>Company & pattern details</h3><p>Make the question easier to find and practise.</p></div></div>
    <label>Companies<input value={companies} maxLength={1800} list="admin-companies" placeholder="e.g. Google, Amazon, Microsoft" {...field('companies')} onChange={e => setCompanies(e.target.value)} />{error('companies')}</label>
    <datalist id="admin-companies">{companyCollections.map(c => <option key={c.id} value={c.name}/>)}</datalist>
    <div className="studio-picks">{companyCollections.map(c=>{
     const active=candidate.companies.some(tag=>tag.toLowerCase()===c.id)
     return <button type="button" key={c.id} aria-pressed={active} onClick={()=>setCompanies((active?candidate.companies.filter(tag=>tag.toLowerCase()!==c.id):[...candidate.companies,c.name]).join(', '))}>{c.name}</button>
    })}</div>
    <p className="admin-hint">Select one or more catalogs. Only the nine supported company names create catalog entries. The question also appears on the public sheet for A–Z topics. Company assignments and source references stay private.</p>
    <label>Pattern tags<input value={tags} maxLength={1800} placeholder="e.g. Two pointers, Prefix sum" onChange={e => setTags(e.target.value)}/></label>
    <label>Company source / reference<input value={q.source} maxLength={1000} placeholder="Source URL, interview report, or your reference" onChange={e => change('source', e.target.value)}/></label>
    <label>Practice notes<textarea value={q.notes} maxLength={2000} rows={3} placeholder="Optional hints or context for learners. Use your own words." {...field('notes')} onChange={e => change('notes', e.target.value)}/>{error('notes')}</label>
   </section>
  </div><aside className="admin-publish"><div className="admin-card"><p className="admin-eyebrow">QUESTION PREVIEW</p><h3 className="admin-preview-title">{q.title || 'Your next great question'}</h3><p>{topic?.title || 'Choose a topic'}{q.difficulty && ` · ${q.difficulty}`}</p><div className="admin-tags">{candidate.companies.map(c => <span key={c}>{c}</span>)}</div><div className="admin-preview-links">{(['leetcode', 'gfg', 'youtube'] as const).map(key => candidate[key] && !validation[key] && <a key={key} href={candidate[key]} target="_blank" rel="noopener noreferrer">{key === 'leetcode' ? 'LeetCode' : key === 'gfg' ? 'GeeksforGeeks' : 'YouTube'}<ArrowUpRight size={14}/></a>)}</div><hr/>
   <label>Visibility<select aria-label="Visibility" value={q.status} onChange={e => change('status', e.target.value as Question['status'])}><option value="draft">Draft · hidden from sheet</option><option value="published">Published · visible in sheet</option></select></label>
   <p className="admin-hint">{q.status === 'draft' ? 'Keep this question private while you review its details.' : 'Publish to the selected topic and company catalogs. Practice notes are visible to students.'}</p>
   <button className="admin-button admin-primary" type="submit">{q.status === 'published' ? <Check size={16}/> : <Save size={16}/>} {q.status === 'published' ? 'Publish question' : 'Save draft'}</button>
   <p className="admin-hint">* Required fields. At least one problem link is required for drafts too.</p>
  </div></aside></div>
 </form>
}


import { curriculum } from '../sheet/curriculum'
import { difficultyOf, type Difficulty } from '../sheet/difficulty'

export type Question = {
 id: string; title: string; topicId: string; groupId: string; difficulty: Difficulty | '';
 leetcode: string; gfg: string; youtube: string; companies: string[]; tags: string[]; importance: number;
 status: 'draft' | 'published'; notes: string; source: string; updatedAt: string;
}
export const storageKey = 'loopwise-admin-questions-v1'
export function blankQuestion(): Question {
 return { id: '', title: '', topicId: '', groupId: '', difficulty: '', leetcode: '', gfg: '', youtube: '', companies: [], tags: [], importance: 0, status: 'draft', notes: '', source: '', updatedAt: '' }
}
function videoUrl(value: string): boolean {
 try {
  const url = new URL(value)
  if (url.protocol !== 'https:' || url.username || url.password || url.port) return false
  if (url.hostname === 'youtu.be') return /^\/[a-z0-9_-]{6,}$/i.test(url.pathname)
  if (!['youtube.com', 'www.youtube.com'].includes(url.hostname)) return false
  if (url.pathname === '/watch') return /^[a-z0-9_-]{6,}$/i.test(url.searchParams.get('v') || '')
  return /^\/shorts\/[a-z0-9_-]{6,}\/?$/i.test(url.pathname)
 } catch { return false }
}
export function splitTags(value: string): string[] {
 return [...new Map(value.split(',').map(s => s.trim()).filter(Boolean).map(s => [s.toLowerCase(), s])).values()]
}
function problemUrl(value: string, platform: 'leetcode' | 'gfg'): string {
 const url = new URL(value)
 const allowed = platform === 'leetcode' ? ['leetcode.com', 'www.leetcode.com'] : ['geeksforgeeks.org', 'www.geeksforgeeks.org', 'practice.geeksforgeeks.org']
 if (url.protocol !== 'https:' || url.username || url.password || url.port || !allowed.includes(url.hostname)) throw new Error('Invalid platform URL')
 const slug = url.pathname.match(/^\/problems\/([a-z0-9_-]+)(?:\/.*)?$/i)?.[1]
 if (!slug) throw new Error('Use a direct problem URL')
 return `${platform}:${slug.toLowerCase()}`
}
const baseItems = curriculum.flatMap(t => t.groups.flatMap(g => g.items))
const baseIds = new Set(baseItems.map(q => q.id))
export function validateQuestion(q: Question, saved: Question[] = []): Record<string, string> {
 const errors: Record<string, string> = {}
 if (!q.title.trim() || q.title.length > 160) errors.title = 'Enter a question title.'
 const topic = curriculum.find(t => t.id === q.topicId)
 if (!topic) errors.topicId = 'Choose a topic.'
 if (!topic?.groups.some(g => g.id === q.groupId)) errors.groupId = 'Choose a subtopic in this topic.'
 if (!['Easy', 'Medium', 'Hard'].includes(q.difficulty)) errors.difficulty = 'Choose a difficulty.'
 if (!q.leetcode.trim() && !q.gfg.trim()) errors.links = 'Add at least one LeetCode or GeeksforGeeks problem link.'
 for (const platform of ['leetcode', 'gfg'] as const) {
  if (!q[platform]) continue
  try {
   const key = problemUrl(q[platform], platform)
   const duplicates = [...baseItems.filter(item => item.id !== q.id && !saved.some(s => s.id === item.id)).map(item => item.link?.url || ''), ...saved.filter(s => s.id !== q.id).flatMap(s => [s.leetcode, s.gfg])]
   if (duplicates.some(value => { try { return problemUrl(value, platform) === key } catch { return false } })) errors.links = 'This problem link already exists. Edit the existing question instead.'
  } catch { errors[platform] = `Enter a direct HTTPS ${platform === 'leetcode' ? 'LeetCode' : 'GeeksforGeeks'} problem link.` }
 }
 if (q.youtube && !videoUrl(q.youtube)) errors.youtube = 'Enter a direct HTTPS YouTube video link.'
 if (!['draft', 'published'].includes(q.status)) errors.status = 'Choose a valid publication status.'
 if (!Number.isInteger(q.importance) || q.importance < 0 || q.importance > 3) errors.importance = 'Priority must be between 0 and 3.'
 if (q.companies.length > 30 || q.tags.length > 30 || [...q.companies, ...q.tags].some(s => !s.trim() || s.length > 60)) errors.companies = 'Use up to 30 companies and tags, each under 60 characters.'
 if (q.notes.length > 2000 || q.source.length > 1000 || q.leetcode.length > 2048 || q.gfg.length > 2048 || q.youtube.length > 2048) errors.notes = 'One or more fields exceeds the allowed length.'
 return errors
}
export function parseRecord(value: unknown): Question {
 if (!value || typeof value !== 'object') throw new Error('Invalid question record.')
 const data = value as Record<string, unknown>
 const q = blankQuestion()
 for (const key of ['id', 'title', 'topicId', 'groupId', 'difficulty', 'leetcode', 'gfg', 'status', 'notes', 'source', 'updatedAt'] as const) {
  if (typeof data[key] !== 'string') throw new Error(`Invalid ${key}.`)
 }
 if (data.youtube !== undefined && typeof data.youtube !== 'string') throw new Error('Invalid youtube.')
 if (typeof data.importance !== 'number' || !Array.isArray(data.companies) || !Array.isArray(data.tags) || ![...data.companies, ...data.tags].every(s => typeof s === 'string')) throw new Error('Invalid metadata.')
 const parsed = Object.fromEntries(Object.keys(q).map(key => [key, key === 'youtube' ? data.youtube || '' : data[key]])) as Question
 if (!baseIds.has(parsed.id) && !/^custom-[a-z0-9-]{1,80}$/i.test(parsed.id)) throw new Error('Invalid question identity.')
 if (!Number.isFinite(Date.parse(parsed.updatedAt))) throw new Error('Invalid update date.')
 if (Object.keys(validateQuestion(parsed)).length) throw new Error('Invalid question details.')
 return parsed
}
let published:Question[]|undefined
export const publicCounts:Record<string,number>={}
export function loadPublicCatalog(data:{rows:unknown[];hidden:string[];counts:Record<string,number>}) {
 const rows=data.rows.map(parseRecord)
 published=[...rows,...data.hidden.map(id=>({...blankQuestion(),id}))]
 Object.assign(publicCounts,data.counts)
}
export function publicQuestions(){return published??[]}
export function readQuestions(): Question[] {
 if(published)return published
 try {
  const raw = localStorage.getItem(storageKey)
  if (!raw) return []
  const data: unknown = JSON.parse(raw)
  if (!Array.isArray(data)) throw new Error()
  const rows = data.map(parseRecord)
  if (new Set(rows.map(q => q.id)).size !== rows.length) throw new Error()
  return rows
 } catch { throw new Error('Could not read saved question data. Export or recover your browser storage before making changes.') }
}
function writeQuestions(rows: Question[]) {
 try { localStorage.setItem(storageKey, JSON.stringify(rows)) }
 catch { throw new Error('Could not save questions. Browser storage may be full or disabled. Your previous saved data was not changed.') }
}
export function prepareQuestion(input: Question, rows:Question[]):Question {
 const errors = validateQuestion(input, rows)
 if (Object.keys(errors).length) throw new Error(Object.values(errors)[0])
 const q: Question = { ...input, id: input.id || `custom-${crypto.randomUUID()}`, title: input.title.trim(), leetcode: input.leetcode.trim(), gfg: input.gfg.trim(), youtube: input.youtube.trim(), companies: splitTags(input.companies.join(',')), tags: splitTags(input.tags.join(',')), updatedAt: new Date().toISOString() }
 return parseRecord(q)
}
export function saveQuestion(input:Question){
 const rows=readQuestions()
 const q=prepareQuestion(input,rows)
 writeQuestions([...rows.filter(row => row.id !== q.id), q])
 return q
}
export function parseBackup(text:string,current:Question[]) {
 if (text.length > 5_000_000) throw new Error('Backup must be under 5 MB.')
 const data = JSON.parse(text)
 if (data?.version !== 1 || !Array.isArray(data.questions)) throw new Error('Choose a Loopwise question backup (version 1).')
 const imported: Question[] = data.questions.map(parseRecord)
 if (new Set(imported.map(q => q.id)).size !== imported.length) throw new Error('Backup contains duplicate identities.')
 const merged = [...current.filter(q => !imported.some(row => row.id === q.id)), ...imported]
 for (const row of imported) {
  const errors = validateQuestion(row, merged)
  if (Object.keys(errors).length) throw new Error(`${row.title}: ${Object.values(errors)[0]}`)
 }
 return {merged,imported}
}
export function importQuestions(text:string){
 writeQuestions(parseBackup(text,readQuestions()).merged)
}
export function catalog(saved: Question[]): Question[] {
 return [...curriculum.flatMap(topic => topic.groups.flatMap(group => group.items.map(item => {
  const managed = saved.find(q => q.id === item.id)
  if (managed) return managed
  return { ...blankQuestion(), id: item.id, title: item.title, topicId: topic.id, groupId: group.id, difficulty: difficultyOf(item), leetcode: item.provider === 'lc' ? item.link?.url || '' : '', gfg: item.provider === 'gfg' && item.link?.kind !== 'search' ? item.link?.url || '' : '', importance: item.importance, status: 'published' as const }
 }))), ...saved.filter(q => !baseIds.has(q.id))]
}
export function buildCurriculum(saved: Question[]) {
 const sections = curriculum.map(topic => ({ ...topic, groups: topic.groups.map(group => ({ ...group, items: group.items.filter(item => !saved.some(q => q.id === item.id)).map(item => ({ ...item, companies: [] as string[], tags: [] as string[], notes: '', youtube: '', adminDifficulty: '', additionalLinks: [] as { provider: string; url: string }[] })) })) }))
 for (const q of saved.filter(row => row.status === 'published')) {
  const group = sections.find(t => t.id === q.topicId)?.groups.find(g => g.id === q.groupId)
  if (!group) continue
  group.items.push({ id: q.id, title: q.title, sourceText: q.source, importance: q.importance, kind: 'practice', provider: q.leetcode ? 'lc' : 'gfg', link: { url: q.leetcode || q.gfg, kind: 'direct' }, youtube: q.youtube, difficulty: q.difficulty, adminDifficulty: q.difficulty, companies: q.companies, tags: q.tags, notes: q.notes, additionalLinks: q.leetcode && q.gfg ? [{ provider: 'gfg', url: q.gfg }] : [] })
 }
 return sections
}

import { studyStorage } from './studyStorage'
export type AttemptOutcome = 'independent' | 'hints' | 'retry'

export type AttemptRecord = {
 id: string
 outcome: AttemptOutcome
 note: string
 attemptedAt: string
 timezone: string
 reviewDate: string
}

export type ProblemStudy = { bookmarked: boolean; attempts: AttemptRecord[] }
export type StudyState = { version: 1; problems: Record<string, ProblemStudy> }
export type AttemptInput = { outcome: AttemptOutcome; note: string; reviewDate: string }

export const storageKey = 'loopwise-study-v1'
const bookmarkPrefix = 'placementsheet-bookmark:'
const attemptPrefix = 'placementsheet-attempt:'
const intervalDays: Record<AttemptOutcome, number> = { independent: 7, hints: 3, retry: 1 }

export function emptyStudyState(): StudyState { return { version: 1, problems: {} } }

function isDate(value: string): boolean {
 if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
 const [year, month, day] = value.split('-').map(Number)
 const parsed = new Date(Date.UTC(year, month - 1, day))
 return parsed.getUTCFullYear() === year && parsed.getUTCMonth() === month - 1 && parsed.getUTCDate() === day
}

function parseStudyState(value: unknown): StudyState {
 if (!value || typeof value !== 'object') throw new Error('Invalid study data.')
 const data = value as Record<string, unknown>
 if (data.version !== 1 || !data.problems || typeof data.problems !== 'object' || Array.isArray(data.problems)) throw new Error('Invalid study data.')
 const problems: Record<string, ProblemStudy> = {}
 for (const [questionId, raw] of Object.entries(data.problems as Record<string, unknown>)) {
  if (!questionId || !raw || typeof raw !== 'object') throw new Error('Invalid study data.')
  const problem = raw as Record<string, unknown>
  if (typeof problem.bookmarked !== 'boolean' || !Array.isArray(problem.attempts)) throw new Error('Invalid study data.')
  const attempts = problem.attempts.map(rawAttempt => {
   if (!rawAttempt || typeof rawAttempt !== 'object') throw new Error('Invalid study data.')
   const attempt = rawAttempt as Record<string, unknown>
   if (typeof attempt.id !== 'string' || !['independent', 'hints', 'retry'].includes(String(attempt.outcome)) || typeof attempt.note !== 'string' || typeof attempt.attemptedAt !== 'string' || !Number.isFinite(Date.parse(attempt.attemptedAt)) || typeof attempt.timezone !== 'string' || typeof attempt.reviewDate !== 'string' || !isDate(attempt.reviewDate)) throw new Error('Invalid study data.')
   return attempt as AttemptRecord
  })
  problems[questionId] = { bookmarked: problem.bookmarked, attempts }
 }
 return { version: 1, problems }
}

export function isStudyStorageKey(key: string | null) {
 return key === null || key === storageKey || key.startsWith(bookmarkPrefix) || key.startsWith(attemptPrefix)
}

export function readStudyState(): StudyState {
 try {
  const raw = studyStorage.getItem(storageKey)
  const state = raw ? parseStudyState(JSON.parse(raw)) : emptyStudyState()
  const attempts = []
  for (const key of studyStorage.keys()) {
   if (key.startsWith(bookmarkPrefix)) {
    const id = key.slice(bookmarkPrefix.length)
    const problem = state.problems[id] ??= { bookmarked: false, attempts: [] }
    problem.bookmarked = studyStorage.getItem(key) === 'true'
   }
   if (key.startsWith(attemptPrefix)) {
    const entry = studyStorage.getItem(key)
    if (entry) attempts.push(JSON.parse(entry) as { questionId: string; attempt: AttemptRecord })
   }
  }
  attempts.sort((left, right) => left.attempt.attemptedAt.localeCompare(right.attempt.attemptedAt))
  for (const { questionId, attempt } of attempts) {
   const problem = state.problems[questionId] ??= { bookmarked: false, attempts: [] }
   if (!problem.attempts.some(existing => existing.id === attempt.id)) problem.attempts.push(attempt)
  }
  return parseStudyState(state)
 } catch { throw new Error('Your saved study data could not be read. Export or recover this browser before recording new work.') }
}

export function writeBookmark(questionId: string, bookmarked: boolean) {
 writeStudyEntry(bookmarkPrefix + questionId, String(bookmarked))
}

export function writeAttempt(questionId: string, attempt: AttemptRecord) {
 writeStudyEntry(attemptPrefix + attempt.id, JSON.stringify({ questionId, attempt }))
}

function writeStudyEntry(key: string, value: string) {
 try { studyStorage.setItem(key, value) }
 catch { throw new Error('Could not save your study data. Browser storage may be full or disabled.') }
}

export function writeStudyState(state: StudyState): void {
 try { studyStorage.setItem(storageKey, JSON.stringify(parseStudyState(state))) }
 catch (error) {
  if (error instanceof Error && /Invalid study data/.test(error.message)) throw error
  throw new Error('Could not save your study data. Browser storage may be full or disabled.')
 }
}

export function toggleBookmark(state: StudyState, questionId: string): StudyState {
 const current = state.problems[questionId] || { bookmarked: false, attempts: [] }
 return { ...state, problems: { ...state.problems, [questionId]: { ...current, bookmarked: !current.bookmarked } } }
}

function dateInTimezone(value: Date, timezone: string): [number, number, number] {
 const parts = new Intl.DateTimeFormat('en-US', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(value)
 const get = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find(part => part.type === type)?.value)
 return [get('year'), get('month'), get('day')]
}

export function reviewDateFor(outcome: AttemptOutcome, attemptedAt = new Date(), timezone = Intl.DateTimeFormat().resolvedOptions().timeZone): string {
 const [year, month, day] = dateInTimezone(attemptedAt, timezone)
 const next = new Date(Date.UTC(year, month - 1, day + intervalDays[outcome]))
 return next.toISOString().slice(0, 10)
}

export function recordAttempt(state: StudyState, questionId: string, input: AttemptInput, attemptedAt = new Date(), timezone = Intl.DateTimeFormat().resolvedOptions().timeZone): StudyState {
 if (!['independent', 'hints', 'retry'].includes(input.outcome)) throw new Error('Choose a valid attempt outcome.')
 if (input.reviewDate && !isDate(input.reviewDate)) throw new Error('Choose a valid review date.')
 const current = state.problems[questionId] || { bookmarked: false, attempts: [] }
 const attempt: AttemptRecord = {
  id: crypto.randomUUID(),
  outcome: input.outcome,
  note: input.note.trim(),
  attemptedAt: attemptedAt.toISOString(),
  timezone,
  reviewDate: input.reviewDate || reviewDateFor(input.outcome, attemptedAt, timezone),
 }
 return { ...state, problems: { ...state.problems, [questionId]: { ...current, attempts: [...current.attempts, attempt] } } }
}

export function latestAttempt(problem?: ProblemStudy): AttemptRecord | undefined {
 return problem?.attempts.at(-1)
}

export function isDue(problem: ProblemStudy | undefined, today: string): boolean {
 const latest = latestAttempt(problem)
 return !!latest && latest.reviewDate <= today
}

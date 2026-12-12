import { studyStorage } from './studyStorage'
const legacyStorageKey = 'loopwise-sheet-v1'
const completionPrefix = 'placementsheet-completed:'

export type CompletionDates = Map<string, string | null>

export function localDateKey(date = new Date()): string {
 const month = String(date.getMonth() + 1).padStart(2, '0')
 const day = String(date.getDate()).padStart(2, '0')
 return `${date.getFullYear()}-${month}-${day}`
}

function readLegacyCompletions(): CompletionDates {
 try {
  const stored: unknown = JSON.parse(studyStorage.getItem(legacyStorageKey) || '[]')
  if (Array.isArray(stored)) {
   return new Map(stored.filter((id): id is string => typeof id === 'string').map(id => [id, null]))
  }
  if (!stored || typeof stored !== 'object' || !('dates' in stored) || !stored.dates || typeof stored.dates !== 'object' || Array.isArray(stored.dates)) return new Map()
  return new Map(Object.entries(stored.dates).filter((entry): entry is [string, string | null] => (
   entry[1] === null || (typeof entry[1] === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(entry[1]))
  )))
 } catch { return new Map() }
}

export function isCompletionStorageKey(key: string | null) {
 return key === null || key === legacyStorageKey || key.startsWith(completionPrefix)
}

export function readCompletions(): CompletionDates {
 const completed = readLegacyCompletions()
 try {
  for (const key of studyStorage.keys()) {
   if (!key.startsWith(completionPrefix)) continue
   const id = key.slice(completionPrefix.length)
   const value = studyStorage.getItem(key)
   if (value === 'false') completed.delete(id)
   else if (value && /^\d{4}-\d{2}-\d{2}$/.test(value)) completed.set(id, value)
  }
 } catch { /* Preserve any available legacy progress. */ }
 return completed
}

// A separate key keeps one problem's write from replacing another tab's progress.
export function writeCompletion(id: string, done: boolean) {
 if (done && readCompletions().has(id)) return
 studyStorage.setItem(completionPrefix + id, done ? localDateKey() : 'false')
}

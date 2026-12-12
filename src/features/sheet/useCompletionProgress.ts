import { useEffect, useRef, useState } from 'react'
import { isCompletionStorageKey, localDateKey, readCompletions, writeCompletion } from './completionDates'

export function useCompletionProgress() {
 const [completed, setCompleted] = useState(readCompletions)
 const [saveError, setSaveError] = useState(false)
 const pendingChanges = useRef(new Map<string, boolean>())

 function sync() {
  const latest = readCompletions()
  for (const [id, done] of pendingChanges.current) {
   if (done && !latest.has(id)) latest.set(id, localDateKey())
   if (!done) latest.delete(id)
  }
  setCompleted(latest)
 }

 useEffect(() => {
  function syncFromTab(event: StorageEvent) {
   if (isCompletionStorageKey(event.key)) sync()
  }
  window.addEventListener('storage', syncFromTab)
  return () => window.removeEventListener('storage', syncFromTab)
 }, [])

 function setCompletion(id: string, done: boolean) {
  pendingChanges.current.set(id, done)
  for (const [key, checked] of pendingChanges.current) {
   try {
    writeCompletion(key, checked)
    pendingChanges.current.delete(key)
   } catch { /* Keep failed changes visible in this tab and retry on the next edit. */ }
  }
  setSaveError(pendingChanges.current.size > 0)
  sync()
 }

 return { completed, saveError, setCompletion }
}

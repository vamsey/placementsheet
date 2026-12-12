import { useState } from 'react'
import type { StudyState } from './studyState'

type Question = { id: string; title: string }

export default function MistakeNotebook({ questions, study, onPractice }: {
 questions: Question[]
 study: StudyState
 onPractice: (id: string) => void
}) {
 const [query, setQuery] = useState('')
 const [open, setOpen] = useState(false)
 const needle = query.trim().toLowerCase()
 const notes = questions.flatMap(question => (study.problems[question.id]?.attempts ?? [])
  .filter(attempt => attempt.note.trim())
  .map(attempt => ({ question, attempt })))
 const matches = notes.filter(({ question, attempt }) =>
  !needle || question.title.toLowerCase().includes(needle) || attempt.note.toLowerCase().includes(needle))
 matches.sort((left, right) => Date.parse(right.attempt.attemptedAt) - Date.parse(left.attempt.attemptedAt))

 return <details className="sheet-notebook" onToggle={event => setOpen(event.currentTarget.open)}>
  <summary>Mistake notebook <span>{notes.length}</span></summary>
  {open && (!notes.length ? <p>Add a mistake note when you log an attempt to see it here.</p> : <>
   <label>Search notes <input type="search" value={query} onChange={event => setQuery(event.target.value)} /></label>
   {!matches.length && <p role="status">No notes match your search.</p>}
   <ul>{matches.map(({ question, attempt }) => <li key={attempt.id}>
    <h3>{question.title}</h3>
    <time dateTime={attempt.attemptedAt}>{new Date(attempt.attemptedAt).toLocaleDateString()}</time>
    <p>{attempt.note}</p>
    <button type="button" onClick={() => onPractice(question.id)}>Log another attempt<span className="sr-only"> for {question.title}</span></button>
   </li>)}</ul>
  </>)}
 </details>
}

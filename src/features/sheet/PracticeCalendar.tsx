import { useState } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight, Flame } from 'lucide-react'
import { localDateKey, type CompletionDates } from './completionDates'

const weekdays = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']
const monthLabel = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' })
const dateLabel = new Intl.DateTimeFormat(undefined, { month: 'long', day: 'numeric', year: 'numeric' })

function countLabel(count: number) {
 return `${count} ${count === 1 ? 'problem' : 'problems'} completed`
}

export default function PracticeCalendar({ completions }: { completions: CompletionDates }) {
 const now = new Date()
 const today = localDateKey(now)
 const [view, setView] = useState(() => new Date(now.getFullYear(), now.getMonth(), 1))
 const [selected, setSelected] = useState(() => now)
 const year = view.getFullYear()
 const month = view.getMonth()
 const dayCount = new Date(year, month + 1, 0).getDate()
 const counts = new Map<string, number>()
 for (const date of completions.values()) {
  if (date) counts.set(date, (counts.get(date) ?? 0) + 1)
 }

 const heatmap = Array.from({ length: 28 }, (_, index) => {
  const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + index - 27)
  return { date, count: counts.get(localDateKey(date)) ?? 0 }
 })
 const streakDate = new Date(now)
 if (!counts.has(today)) streakDate.setDate(streakDate.getDate() - 1)
 let streak = 0
 while (counts.has(localDateKey(streakDate))) {
  streak++
  streakDate.setDate(streakDate.getDate() - 1)
 }

 function moveMonth(offset: number) {
  const next = new Date(year, month + offset, 1)
  setView(next)
  setSelected(localDateKey(next).slice(0, 7) === today.slice(0, 7) ? now : next)
 }

 return <section className="sheet-calendar" id="practice-calendar" aria-labelledby="sheet-calendar-title">
  <h2 id="sheet-calendar-title"><CalendarDays size={18} aria-hidden="true" /> Practice calendar</h2>
  <p className="sheet-streak"><Flame size={16} aria-hidden="true" /> <strong>{streak}-day streak</strong></p>
  <div className="sheet-heatmap" role="img" aria-label={`Practice on ${heatmap.filter(day => day.count > 0).length} of the last 28 days`}>
   {heatmap.map(({ date, count }) => <span key={localDateKey(date)} data-level={Math.min(count, 3)}
    title={`${dateLabel.format(date)}, ${countLabel(count)}`} />)}
  </div>
  <p className="sheet-calendar-count" aria-live="polite"><span>Today</span><strong>{countLabel(counts.get(today) ?? 0)}</strong></p>
  <details className="sheet-calendar-details">
   <summary>View practice calendar</summary>
  <div className="sheet-calendar-month">
   <button type="button" aria-label="Previous month" onClick={() => moveMonth(-1)}><ChevronLeft size={16} aria-hidden="true" /></button>
   <strong aria-live="polite">{monthLabel.format(view)}</strong>
   <button type="button" aria-label="Next month" onClick={() => moveMonth(1)}><ChevronRight size={16} aria-hidden="true" /></button>
  </div>
  <div className="sheet-calendar-grid">
   {weekdays.map(day => <span key={day} className="sheet-weekday">{day}</span>)}
   {Array.from({ length: view.getDay() }, (_, index) => <span key={`blank-${index}`} aria-hidden="true" />)}
   {Array.from({ length: dayCount }, (_, index) => {
    const date = new Date(year, month, index + 1)
    const key = localDateKey(date)
    const count = counts.get(key) ?? 0
    return <button type="button" key={key} className={count ? 'has-practice' : undefined}
     aria-current={key === today ? 'date' : undefined} aria-pressed={key === localDateKey(selected)}
     onClick={() => setSelected(date)}>
     {index + 1}
     {count > 0 && <span className="sheet-day-count">{count}</span>}
     <span className="sr-only">{count > 0 ? (count === 1 ? 'problem completed on' : 'problems completed on') : 'No problems completed on'} {dateLabel.format(date)}</span>
    </button>
   })}
  </div>
  <div className="sheet-calendar-count" aria-live="polite">
   <span>{localDateKey(selected) === today ? 'Today' : dateLabel.format(selected)}</span>
   <strong>{countLabel(counts.get(localDateKey(selected)) ?? 0)}</strong>
  </div>
  </details>
 </section>
}


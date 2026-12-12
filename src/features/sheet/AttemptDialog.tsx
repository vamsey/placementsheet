import { useState } from 'react'
import Modal from '../../components/Modal'
import { OutcomeControl, ReviewResult } from '../../components/Attempt'
import type { Outcome } from '../../data'
import type { AttemptInput, AttemptRecord } from './studyState'

type Props = {
 title: string
 existing?: AttemptRecord
 onSave: (attempt: AttemptInput) => void
 onClose: () => void
}

export default function AttemptDialog({ title, existing, onSave, onClose }: Props) {
 const [outcome, setOutcome] = useState<Outcome>(existing?.outcome ?? 'hints')
 const [note, setNote] = useState(existing?.note ?? '')
 const [reviewDate, setReviewDate] = useState(existing?.reviewDate ?? '')
 return <Modal title={title} id="sheet-attempt-title" onClose={onClose}>
  <div className="sheet-attempt-dialog">
   <p>Record what actually happened. Opening a practice link alone never counts as a solve.</p>
   <OutcomeControl outcome={outcome} onChange={setOutcome} />
   <label>Mistake note<textarea aria-label="Mistake note" maxLength={2000} rows={4} value={note} onChange={event => setNote(event.target.value)} placeholder="What tripped you up, and what will you notice next time?" /></label>
   <label>Review date<input aria-label="Review date" type="date" value={reviewDate} onChange={event => setReviewDate(event.target.value)} /></label>
   <p className="sheet-attempt-hint">Change the date to override automatic review. Retry in 1 day, hints in 3, independent solves in 7.</p>
   <ReviewResult outcome={outcome} />
   <button className="ui-button" onClick={() => onSave({ outcome, note, reviewDate: reviewDate === existing?.reviewDate ? "" : reviewDate })}>Save attempt</button>
  </div>
 </Modal>
}

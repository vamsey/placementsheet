import type { Question } from '../../domain/types'

import { readCompletions } from '../sheet/completionDates'

export function readCompletedQuestionIds(): Set<string> {
 return new Set(readCompletions().keys())
}

export function companyProgress(questions: Question[], completedIds: Set<string>) {
 const completed = questions.filter(question => completedIds.has(question.id)).length
 const total = questions.length
 return { completed, total, percent: total ? Math.round(completed / total * 100) : 0 }
}

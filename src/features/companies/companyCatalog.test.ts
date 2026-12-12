import { beforeEach, describe, expect, it } from 'vitest'
import type { Company, Question } from '../../domain/types'
import { buildCompanyCatalog, getCompanyBySlug } from './companyCatalog'
import { companyProgress, readCompletedQuestionIds } from './companyProgress'

const questions: Question[] = [
 { id: 'q-1', title: 'Two Sum', topicId: 'arrays', topic: 'Arrays', difficulty: 'Easy', pattern: 'Hashing', platformLinks: [{ platform: 'leetcode', url: 'https://leetcode.com/problems/two-sum/' }], companies: [] },
 { id: 'q-2', title: 'Sliding Window Maximum', topicId: 'sliding-window', topic: 'Sliding Window', difficulty: 'Hard', pattern: 'Monotonic deque', platformLinks: [{ platform: 'leetcode', url: 'https://leetcode.com/problems/sliding-window-maximum/' }], companies: [] },
]
const companies: Company[] = [
 { id: 'tcs', slug: 'tcs', name: 'TCS', description: 'Placement practice for TCS candidates.', questionRefs: [{ questionId: 'q-1', frequency: 'high', sourceNote: 'Candidate report, January 2026' }] },
 { id: 'amazon', slug: 'amazon', name: 'Amazon', description: 'Placement practice for Amazon candidates.', questionRefs: [{ questionId: 'q-1', frequency: 'medium', sourceNote: 'Candidate report, February 2026' }, { questionId: 'q-2', frequency: 'low', sourceNote: 'Candidate report, March 2026' }] },
]

beforeEach(() => localStorage.clear())

describe('company catalog', () => {
 it('joins company references to existing questions without duplicating shared problems', () => {
  const catalog = buildCompanyCatalog(questions, companies)
  expect(getCompanyBySlug(catalog, 'amazon')?.questions).toHaveLength(2)
  expect(getCompanyBySlug(catalog, 'tcs')?.questions[0]).toMatchObject({
   id: 'q-1',
   companies: [
    { companyId: 'tcs', frequency: 'high', sourceNote: 'Candidate report, January 2026' },
    { companyId: 'amazon', frequency: 'medium', sourceNote: 'Candidate report, February 2026' },
   ],
  })
 })

 it('rejects unknown and duplicate question references before they can be published', () => {
  expect(() => buildCompanyCatalog(questions, [{ ...companies[0], questionRefs: [{ questionId: 'missing', frequency: 'high', sourceNote: 'Candidate report' }] }])).toThrow(/unknown question/i)
  expect(() => buildCompanyCatalog(questions, [{ ...companies[0], questionRefs: [companies[0].questionRefs[0], companies[0].questionRefs[0]] }])).toThrow(/duplicate/i)
 })

 it('derives company progress from the existing sheet completion key', () => {
  localStorage.setItem('loopwise-sheet-v1', JSON.stringify(['q-1', 'unrelated']))
  const completed = readCompletedQuestionIds()
  expect(companyProgress(questions, completed)).toEqual({ completed: 1, total: 2, percent: 50 })
  localStorage.setItem('loopwise-sheet-v1', '{broken')
  expect(readCompletedQuestionIds()).toEqual(new Set())
 })
})

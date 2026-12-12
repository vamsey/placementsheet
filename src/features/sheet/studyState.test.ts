import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
 emptyStudyState,
 isDue,
 readStudyState,
 recordAttempt,
 reviewDateFor,
 storageKey,
 toggleBookmark,
 writeStudyState,
} from './studyState'

beforeEach(() => { localStorage.clear(); vi.restoreAllMocks() })

describe('learner study state', () => {
 it('starts empty, persists bookmarks, and rejects malformed saved state', () => {
  expect(readStudyState()).toEqual(emptyStudyState())
  const bookmarked = toggleBookmark(emptyStudyState(), 'two-sum')
  expect(bookmarked.problems['two-sum'].bookmarked).toBe(true)
  writeStudyState(bookmarked)
  expect(readStudyState()).toEqual(bookmarked)
  expect(toggleBookmark(bookmarked, 'two-sum').problems['two-sum'].bookmarked).toBe(false)
  localStorage.setItem(storageKey, '{bad json')
  expect(() => readStudyState()).toThrow(/study data/i)
 })

 it('uses transparent one, three, and seven day review intervals', () => {
  const attemptedAt = new Date('2026-11-14T08:30:00.000Z')
  expect(reviewDateFor('retry', attemptedAt, 'UTC')).toBe('2026-11-15')
  expect(reviewDateFor('hints', attemptedAt, 'UTC')).toBe('2026-11-17')
  expect(reviewDateFor('independent', attemptedAt, 'UTC')).toBe('2026-11-21')
  expect(reviewDateFor('retry', new Date('2026-12-31T23:30:00.000Z'), 'UTC')).toBe('2027-01-01')
 })

 it('appends honest attempt history and honors an explicit review date', () => {
  const started = toggleBookmark(emptyStudyState(), 'two-sum')
  const first = recordAttempt(started, 'two-sum', { outcome: 'hints', note: 'Missed the complement', reviewDate: '' }, new Date('2026-11-14T08:30:00.000Z'), 'UTC')
  const second = recordAttempt(first, 'two-sum', { outcome: 'independent', note: '', reviewDate: '2026-11-20' }, new Date('2026-11-15T08:30:00.000Z'), 'UTC')
  expect(second.problems['two-sum'].bookmarked).toBe(true)
  expect(second.problems['two-sum'].attempts).toHaveLength(2)
  expect(second.problems['two-sum'].attempts[0]).toMatchObject({ outcome: 'hints', note: 'Missed the complement', reviewDate: '2026-11-17', timezone: 'UTC' })
  expect(second.problems['two-sum'].attempts[1]).toMatchObject({ outcome: 'independent', reviewDate: '2026-11-20' })
  expect(isDue(second.problems['two-sum'], '2026-11-19')).toBe(false)
  expect(isDue(second.problems['two-sum'], '2026-11-20')).toBe(true)
 })

 it('reports blocked browser storage instead of claiming a save', () => {
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('quota') })
  expect(() => writeStudyState(emptyStudyState())).toThrow(/could not save/i)
 })
})

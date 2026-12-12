import { describe, expect, it } from 'vitest'
import { difficultyOf, difficultyDetails } from './difficulty'
import { curriculum } from './curriculum'

describe('Reviewed sheet difficulty', () => {
 it('uses LeetCode ratings from its official public catalog', () => {
  expect(difficultyOf({ id: 'w2d3i0' })).toBe('Easy')
  expect(difficultyOf({ id: 'nc250-contains-duplicate' })).toBe('Easy')
  expect(difficultyOf({ id: 'w5d1i4' })).toBe('Medium')
  expect(difficultyDetails({ id: 'w5d1i4' }).source).toBe('LeetCode')
 })
 it('uses reviewed GFG matches and normalizes Basic to the three-level scale', () => {
  expect(difficultyOf({ id: 'w1d0i6' })).toBe('Easy')
  expect(difficultyDetails({ id: 'w1d0i6' }).sourceDifficulty).toBe('Basic')
  expect(difficultyOf({ id: 'w13d1i0' })).toBe('Hard')
  expect(difficultyDetails({ id: 'w13d1i0' }).source).toBe('GeeksforGeeks')
 })
 it('clearly identifies estimates for constrained or combined exercises', () => {
  expect(difficultyOf({ id: 'w13d3i1' })).toBe('Medium')
  expect(difficultyDetails({ id: 'w13d3i1' }).source).toBe('Estimated')
  expect(difficultyDetails({ id: 'w13d3i1' }).rationale).toMatch(/Morris/)
 })
 it('covers every question with a rating and traceable evidence or estimate rationale', () => {
  const items = curriculum.flatMap(topic => topic.groups.flatMap(group => group.items))
  expect(items).toHaveLength(491)
  for (const item of items) {
   const info = difficultyDetails(item)
   expect(['Easy', 'Medium', 'Hard']).toContain(info.difficulty)
   if (info.source === 'Estimated') expect(info.rationale).toBeTruthy()
   else expect(info.url).toMatch(/^https:\/\/(leetcode.com|www.geeksforgeeks.org)\//)
  }
  expect(items.filter(item => difficultyDetails(item).source === 'Estimated')).toHaveLength(26)
 })
 it('resolves canonical LeetCode links and refuses silent guesses for unknown records', () => {
  expect(difficultyOf({ id: 'another', link: { url: 'https://leetcode.com/problems/two-sum/?x=1' } })).toBe('Easy')
  expect(() => difficultyOf({ id: 'unknown' })).toThrow(/unreviewed/i)
 })
})

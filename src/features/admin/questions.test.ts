import { beforeEach, describe, expect, it, vi } from 'vitest'
import { curriculum } from '../sheet/curriculum'
import { blankQuestion, validateQuestion, saveQuestion, readQuestions, buildCurriculum, importQuestions, storageKey } from './questions'

const sample = () => ({ ...blankQuestion(), title: 'Fresh array exercise', topicId: 'arrays', groupId: curriculum.find(t => t.id === 'arrays')!.groups[0].id, difficulty: 'Medium' as const, leetcode: 'https://leetcode.com/problems/fresh-array-exercise/', companies: ['Google'], status: 'published' as const })
beforeEach(() => { localStorage.clear(); vi.restoreAllMocks() })
describe('question administration', () => {
 it('accepts reviewed YouTube videos, rejects unsafe video destinations, and publishes the resource', () => {
  expect((blankQuestion() as unknown as Record<string, unknown>).youtube).toBe('')
  for (const youtube of [
   'https://www.youtube.com/watch?v=abc123XYZ_0',
   'https://youtu.be/abc123XYZ_0',
   'https://www.youtube.com/shorts/abc123XYZ_0',
  ]) expect(validateQuestion({ ...sample(), youtube } as never)).toEqual({})
  for (const youtube of [
   'http://www.youtube.com/watch?v=abc123XYZ_0',
   'https://youtube.com.evil.test/watch?v=abc123XYZ_0',
   'https://user:pass@youtube.com/watch?v=abc123XYZ_0',
   'https://www.youtube.com/@channel',
  ]) expect(validateQuestion({ ...sample(), youtube } as never).youtube).toBeTruthy()

  const saved = saveQuestion({ ...sample(), youtube: 'https://youtu.be/abc123XYZ_0' } as never)
  const item = buildCurriculum([saved]).flatMap(t => t.groups.flatMap(g => g.items)).find(q => q.id === saved.id)
  expect(item).toMatchObject({ youtube: 'https://youtu.be/abc123XYZ_0' })
 })

 it('imports version-one backups created before video links existed', () => {
  const legacy = { ...saveQuestion(sample()) } as Record<string, unknown>
  delete legacy.youtube
  localStorage.clear()
  importQuestions(JSON.stringify({ version: 1, questions: [legacy] }))
  expect(readQuestions()).toHaveLength(1)
  expect((readQuestions()[0] as unknown as Record<string, unknown>).youtube).toBe('')
 })

 it('requires title, placement, difficulty and a real platform problem URL', () => {
  expect(Object.keys(validateQuestion(blankQuestion()))).toEqual(expect.arrayContaining(['title', 'topicId', 'groupId', 'difficulty', 'links']))
  for (const url of ['javascript:alert(1)', 'https://leetcode.com.evil.com/problems/test/', 'https://leetcode.com/', 'http://leetcode.com/problems/test/', 'https://user:pass@leetcode.com/problems/test/']) {
   expect(validateQuestion({ ...sample(), leetcode: url }).leetcode).toBeTruthy()
  }
  expect(validateQuestion({ ...sample(), leetcode: '', gfg: 'https://www.geeksforgeeks.org/problems/fresh-exercise/1' })).toEqual({})
 })
 it('rejects mismatched subtopics and duplicates including built-in URLs with extra paths', () => {
  expect(validateQuestion({ ...sample(), groupId: 'missing' }).groupId).toBeTruthy()
  expect(validateQuestion({ ...sample(), leetcode: 'https://leetcode.com/problems/two-sum/description/?envType=company' }).links).toBeTruthy()
 })
 it('persists stable identities, supports edits, and publishes into the selected group', () => {
  const first = saveQuestion(sample())
  const updated = saveQuestion({ ...first, title: 'Renamed exercise', gfg: 'https://www.geeksforgeeks.org/problems/fresh-exercise/1' })
  expect(updated.id).toBe(first.id)
  expect(readQuestions()).toHaveLength(1)
  const items = buildCurriculum(readQuestions()).flatMap(t => t.groups.flatMap(g => g.items))
  expect(items.find(q => q.id === first.id)).toMatchObject({ title: 'Renamed exercise', difficulty: 'Medium', companies: ['Google'] })
  saveQuestion({ ...updated, status: 'draft' })
  expect(buildCurriculum(readQuestions()).flatMap(t => t.groups.flatMap(g => g.items)).some(q => q.id === first.id)).toBe(false)
 })
 it('refuses malformed storage rather than overwriting it and reports storage failures', () => {
  localStorage.setItem(storageKey, '{broken')
  expect(() => saveQuestion(sample())).toThrow(/saved question data/i)
  expect(localStorage.getItem(storageKey)).toBe('{broken')
  localStorage.clear()
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('quota') })
  expect(() => saveQuestion(sample())).toThrow(/could not save/i)
 })
 it('imports validated backups atomically and rejects unsafe or duplicate input', () => {
  const row = saveQuestion(sample())
  const backup = JSON.stringify({ version: 1, questions: [row] })
  localStorage.clear()
  importQuestions(backup)
  expect(readQuestions()).toHaveLength(1)
  expect(() => importQuestions(JSON.stringify({ version: 1, questions: [{ ...row, leetcode: 'javascript:alert(1)' }] }))).toThrow()
  expect(readQuestions()[0].leetcode).toBe(row.leetcode)
  expect(() => importQuestions(JSON.stringify({ version: 1, questions: [row, row] }))).toThrow()
 })
})

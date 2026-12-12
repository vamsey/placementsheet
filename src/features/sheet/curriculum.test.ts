import { describe, expect, it } from 'vitest'
import tracker from './tracker.json'
import { curriculum } from './curriculum'
import comparison from '../../../data/neetcode250-comparison.json'

describe('Topic-wise curriculum', () => {
 it('orders prerequisite skills before their applications and separates interval/two-pointer practice', () => {
  const position = (id: string) => curriculum.findIndex(topic => topic.id === id)
  expect(curriculum[0].title).toBe('Foundations')
  expect(position('arrays')).toBeLessThan(position('sorting'))
  expect(position('strings')).toBeLessThan(position('hashing'))
  expect(position('sorting')).toBeLessThan(position('two-pointers'))
  expect(position('two-pointers')).toBeLessThan(position('sliding-window'))
  expect(position('linked-list')).toBeLessThan(position('stacks-queues'))
  expect(position('recursion')).toBeLessThan(position('binary-trees'))
  expect(position('binary-trees')).toBeLessThan(position('bst'))
  expect(position('heaps')).toBeLessThan(position('advanced-graphs'))
  expect(position('intervals')).toBeLessThan(position('greedy'))
  expect(position('graphs')).toBeLessThan(position('advanced-graphs'))
  expect(position('recursion')).toBeLessThan(position('dp'))
  expect(position('strings')).toBeLessThan(position('advanced-strings'))
 })

 it('places every supplied practice entry exactly once and preserves identities and original problem data', () => {
  const source = tracker.sections.flatMap(section => section.groups.flatMap(group => group.items)).filter(item => item.kind === 'practice')
  const arranged = curriculum.flatMap(topic => topic.groups.flatMap(group => group.items))
  expect(arranged).toHaveLength(491)
  expect(new Set(arranged.map(item => item.id)).size).toBe(491)
  for (const original of source) {
   const current = arranged.find(item => item.id === original.id)!
   expect(current).toMatchObject({ id: original.id, title: original.title, sourceText: original.sourceText })
   if (original.link?.kind !== 'search') expect(current.link).toEqual(original.link)
   if (current.link?.kind === 'search') {
    expect(new URL(current.link.url).searchParams.get('q')?.startsWith(String.fromCharCode(92))).toBe(false)
   }
  }
 })

 it('covers all 250 checked NeetCode entries without duplicating existing equivalents', () => {
  const arranged = curriculum.flatMap(topic => topic.groups.flatMap(group => group.items))
  expect(comparison.coverage).toHaveLength(250)
  expect(comparison.addedQuestions).toBe(130)
  for (const entry of comparison.coverage) {
   const matches = arranged.filter(item => item.id === entry.itemId)
   expect(matches).toHaveLength(1)
   if (entry.status === 'added') expect(matches[0].link?.url).toBe(`https://leetcode.com/problems/${entry.slug}/`)
  }
  expect(arranged.filter(item => item.link?.url === 'https://leetcode.com/problems/two-sum/')).toHaveLength(1)
  expect(arranged.filter(item => item.title.toLowerCase() === 'alien dictionary')).toHaveLength(1)
 })

 it('splits mixed sections into correct topics and uses named subtopics with no calendar tasks', () => {
  const parentOf = (title: string) => curriculum.find(topic => topic.groups.some(group => group.items.some(item => item.title === title)))?.title
  expect(parentOf('Count digits')).toBe('Foundations')
  expect(parentOf('Merge sort')).toBe('Sorting')
  expect(parentOf('Count subarrays XOR = K')).toBe('Hashing')
  expect(parentOf('Implement atoi')).toBe('Strings')
  expect(parentOf('N-Queens')).toBe('Recursion & Backtracking')
  expect(parentOf('Insert into BST')).toBe('Binary Search Trees')
  expect(parentOf('Min coins (greedy)')).toBe('Greedy Algorithms')
  expect(parentOf('Min coins')).toBe('Dynamic Programming')
  expect(parentOf('Sieve of Eratosthenes')).toBe('Maths & Geometry')
  expect(parentOf('Meeting Rooms III')).toBe('Intervals')
  expect(parentOf('Network Delay Time')).toBe('Advanced Graphs')
  for (const topic of curriculum) {
   expect(topic.groups.length).toBeGreaterThan(0)
   for (const group of topic.groups) {
    expect(group.label).not.toMatch(/\b(day|week|phase|consolidation)\b/i)
    expect(group.items.length).toBeGreaterThan(0)
    expect(group.items.every(item => item.kind === 'practice')).toBe(true)
   }
  }
 })
})

import { describe, expect, it } from 'vitest'
import { companiesFromModules } from './companies'
import { adminCompanyName, companyRegistry } from './companyRegistry'
import { companyCollections } from '../features/sheet/companies'

describe('optional private company data', () => {
 it('falls back to the same ten companies without a generated module', () => {
  const rows = companiesFromModules({})
  expect(rows.map(row => row.id)).toEqual(companyRegistry.map(row => row.id))
  expect(rows).toHaveLength(10)
  expect(rows.every(row => row.questionRefs.length === 0)).toBe(true)
  expect(companyCollections.map(row => row.id)).toEqual(rows.map(row => row.id))
 })
 it('loads mapping metadata without replacing catalog identities or titles', () => {
  const mapping = { questionId: 'w2d3i0', companyId: 'tcs', frequency: 'high' as const, frequencyScore: 99, sourceNote: 'Supplied report', matchMethod: 'slug', title: 'Source title', alsoInSheetAs: '' }
  const rows = companiesFromModules({ './companies.private.generated.ts': { companyMappings: [mapping] } })
  expect(rows[0].questionRefs[0]).toMatchObject({ questionId: 'w2d3i0', frequencyScore: 99 })
  expect(rows[1].questionRefs).toEqual([])
 })
 it('adapts legacy strings without discarding unknown private labels', () => {
  expect(adminCompanyName(' tCs ')).toBe('TCS')
  expect(adminCompanyName('AMAZON')).toBe('Amazon')
  expect(adminCompanyName('Google')).toBe('Google')
 })
})

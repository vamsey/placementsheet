import { test } from 'node:test'
import assert from 'node:assert/strict'
import { compareCatalog } from './merge-neetcode.mjs'

const reference = (title, slug) => ({ title, slug, category: 'Arrays & Hashing', difficulty: 'Easy' })
const existing = (id, title, url) => ({ id, title, provider: 'lc', link: { url } })

test('matches canonical problem URLs despite different titles, trailing slashes and query strings', () => {
 const result = compareCatalog([reference('Two Sum', 'two-sum')], [existing('old-id', '2Sum', 'https://leetcode.com/problems/two-sum/?source=tracker')])
 assert.equal(result.additions.length, 0)
 assert.equal(result.coverage[0].itemId, 'old-id')
 assert.equal(result.coverage[0].match, 'leetcode-url')
})

test('keeps existing records intact and adds only truly absent destinations with stable IDs', () => {
 const original = [existing('old-id', '2Sum', 'https://leetcode.com/problems/two-sum/')]
 const result = compareCatalog([reference('Two Sum', 'two-sum'), reference('Contains Duplicate', 'contains-duplicate')], original)
 assert.equal(result.additions.length, 1)
 assert.equal(result.additions[0].id, 'nc250-contains-duplicate')
 assert.equal(result.additions[0].link.url, 'https://leetcode.com/problems/contains-duplicate/')
 assert.equal(result.additions[0].difficulty, 'Easy')
 assert.deepEqual(original, [existing('old-id', '2Sum', 'https://leetcode.com/problems/two-sum/')])
})

test('deduplicates explicitly reviewed GFG equivalents but does not fuzzy-match distinct problems', () => {
 const result = compareCatalog([
  reference('Alien Dictionary', 'alien-dictionary'), reference('House Robber', 'house-robber'),
 ], [{ id: 'gfg-alien', title: 'Alien dictionary', provider: 'gfg', link: { url: 'https://duckduckgo.com/?q=alien+dictionary' } },
 existing('robber-ii', 'Non-adjacent max / house robber II', 'https://leetcode.com/problems/house-robber-ii/')], { 'alien-dictionary': 'gfg-alien' })
 assert.equal(result.coverage[0].match, 'reviewed-equivalent')
 assert.deepEqual(result.additions.map(item => item.title), ['House Robber'])
})

test('rejects duplicate reference slugs, unsafe slugs, invalid difficulty and broken alias references', () => {
 assert.throws(() => compareCatalog([reference('A', 'a'), reference('A again', 'a')], []), /duplicate/i)
 assert.throws(() => compareCatalog([reference('Unsafe', '../bad')], []), /slug/i)
 assert.throws(() => compareCatalog([{ ...reference('A', 'a'), difficulty: 'Impossible' }], []), /difficulty/i)
 assert.throws(() => compareCatalog([reference('A', 'a')], [], { a: 'missing-id' }), /alias/i)
})

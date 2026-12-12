import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const sourceUrl = 'https://neetcode.io/practice/practice/neetcode250'

function leetcodeSlug(url) {
 try {
  const parsed = new URL(url)
  if (parsed.protocol !== 'https:' || !['leetcode.com', 'www.leetcode.com'].includes(parsed.hostname)) return null
  return parsed.pathname.match(/^\/problems\/([a-z0-9-]+)\/?$/i)?.[1].toLowerCase() || null
 } catch { return null }
}

export function compareCatalog(reference, existing, aliases = {}) {
 const bySlug = new Map()
 const byId = new Map(existing.map(item => [item.id, item]))
 for (const item of existing) {
  const slug = item.link && leetcodeSlug(item.link.url)
  if (slug && !bySlug.has(slug)) bySlug.set(slug, item)
 }
 const additions = [], coverage = [], seen = new Set()
 for (const row of reference) {
  if (!row.title?.trim() || !row.category?.trim() || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(row.slug)) throw new Error('Invalid reference title, category or slug')
  if (!['Easy', 'Medium', 'Hard'].includes(row.difficulty)) throw new Error('Invalid difficulty')
  if (seen.has(row.slug)) throw new Error(`Duplicate reference slug: ${row.slug}`)
  seen.add(row.slug)
  const direct = bySlug.get(row.slug)
  const aliasId = Object.hasOwn(aliases, row.slug) ? aliases[row.slug] : null
  const alias = aliasId && byId.get(aliasId)
  if (aliasId && !alias) throw new Error(`Invalid reviewed alias: ${aliasId}`)
  const match = direct || alias
  const itemId = match?.id || `nc250-${row.slug}`
  coverage.push({ ...row, itemId, status: match ? 'existing' : 'added', match: direct ? 'leetcode-url' : alias ? 'reviewed-equivalent' : 'new-question' })
  if (!match) additions.push({
   id: itemId, title: row.title, sourceText: row.title, importance: 0, kind: 'practice', provider: 'lc',
   link: { url: `https://leetcode.com/problems/${row.slug}/`, kind: 'source' },
   difficulty: row.difficulty, referenceCategory: row.category, sourceList: 'NeetCode 250', sourceUrl,
  })
 }
 return { additions, coverage }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
 const snapshot = await readFile('data/neetcode250.tsv', 'utf8')
 const lines = snapshot.trim().split(/\r?\n/)
 if (lines.shift() !== 'category|title|slug|difficulty') throw new Error('Invalid reference header')
 const reference = lines.map(line => {
  const columns = line.split('|')
  if (columns.length !== 4) throw new Error('Invalid reference row')
  const [category, title, slug, difficulty] = columns
  return { category, title, slug, difficulty }
 })
 if (reference.length !== 250) throw new Error('Expected all 250 reference entries')
 const tracker = JSON.parse(await readFile('src/features/sheet/tracker.json', 'utf8'))
 const original = tracker.sections.flatMap(section => section.groups.flatMap(group => group.items)).filter(item => item.kind === 'practice')
 // Reviewed exact task equivalent. Do not infer equivalence from similar titles:
 // House Robber II, provinces and other related tasks remain distinct problems.
 const aliases = { 'alien-dictionary': 'w16d5i1' }
 const { additions, coverage } = compareCatalog(reference, original, aliases)
 const report = {
  sourceUrl, inspectedAt: '2026-10-22', referenceCount: reference.length,
  snapshotSha256: createHash('sha256').update(snapshot).digest('hex'),
  browserMetadataFingerprint: 'fnv1a:622a72cf',
  originalPracticeEntries: original.length, existingMatches: coverage.filter(row => row.status === 'existing').length,
  addedQuestions: additions.length, resultingPracticeEntries: original.length + additions.length,
  reviewedEquivalents: aliases, coverage,
 }
 await writeFile('src/features/sheet/neetcode-additions.json', JSON.stringify(additions, null, 2) + '\n')
 await writeFile('data/neetcode250-comparison.json', JSON.stringify(report, null, 2) + '\n')
 console.log(JSON.stringify({ reference: reference.length, matched: report.existingMatches, added: additions.length, total: report.resultingPracticeEntries }))
}

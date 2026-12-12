import { readFile, writeFile, rename } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { createServer } from 'vite'

const headers = ['questionId', 'companyId', 'frequency', 'frequencyScore', 'sourceNote', 'matchMethod', 'title', 'alsoInSheetAs']

export function parseCsv(text) {
 const rows = []
 let row = [], field = '', quoted = false, closed = false
 text = text.replace(/^\uFEFF/, '')
 const endField = () => { row.push(field); field = ''; closed = false }
 for (let i = 0; i < text.length; i++) {
  const c = text[i]
  if (quoted) {
   if (c === '"' && text[i + 1] === '"') { field += '"'; i++ }
   else if (c === '"') { quoted = false; closed = true }
   else field += c
  } else if (c === ',') endField()
  else if (c === '\n' || c === '\r') {
   endField(); rows.push(row); row = []
   if (c === '\r' && text[i + 1] === '\n') i++
  } else if (c === '"' && !field && !closed) quoted = true
  else {
   if (closed || c === '"') throw new Error('Malformed CSV quoting')
   field += c
  }
 }
 if (quoted) throw new Error('Unterminated CSV quote')
 if (field || closed || row.length) { endField(); rows.push(row) }
 return rows
}

export function validateMappings(text, questionIds, companyIds) {
 const [header, ...rows] = parseCsv(text)
 if (JSON.stringify(header) !== JSON.stringify(headers)) throw new Error(`Expected CSV columns: ${headers.join(',')}`)
 const mappings = [], rejected = [], seen = new Set()
 const counts = Object.fromEntries([...companyIds].map(id => [id, 0]))
 rows.forEach((cells, index) => {
  const row = Object.fromEntries(headers.map((key, i) => [key, cells[i] ?? '']))
  const errors = []
  const pair = JSON.stringify([row.questionId, row.companyId])
  if (cells.length !== headers.length) errors.push('incorrect column count')
  if (!questionIds.has(row.questionId)) errors.push(`unknown questionId ${row.questionId}`)
  if (!companyIds.has(row.companyId)) errors.push(`unknown companyId ${row.companyId}`)
  if (seen.has(pair)) errors.push('duplicate (questionId, companyId) pair')
  seen.add(pair)
  if (!['high', 'medium', 'low'].includes(row.frequency)) errors.push('invalid frequency')
  if (!row.frequencyScore.trim() || !Number.isFinite(Number(row.frequencyScore)) || Number(row.frequencyScore) < 0) errors.push('invalid frequencyScore')
  if (!row.sourceNote.trim()) errors.push('blank sourceNote')
  if (errors.length) rejected.push({ row: index + 2, errors })
  else { mappings.push({ ...row, frequencyScore: Number(row.frequencyScore) }); counts[row.companyId]++ }
 })
 return { mappings, counts, rejected, total: rows.length }
}

async function main() {
 const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
 const input = resolve(root, process.argv[2] || 'data/private/company_mappings.csv')
 const output = resolve(root, 'src/data/companies.private.generated.ts')
 const vite = await createServer({ root, appType: 'custom', logLevel: 'error', server: { middlewareMode: true } })
 try {
  const { buildCurriculum } = await vite.ssrLoadModule('/src/features/admin/questions.ts')
  const { companyRegistry } = await vite.ssrLoadModule('/src/data/companyRegistry.ts')
  const ids = new Set(buildCurriculum([]).flatMap(t => t.groups.flatMap(g => g.items.map(q => q.id))))
  const report = validateMappings(await readFile(input, 'utf8'), ids, new Set(companyRegistry.map(c => c.id)))
  console.table(report.counts)
  console.log(`Total: ${report.total}; accepted: ${report.mappings.length}; rejected: ${report.rejected.length}`)
  if (report.rejected.length) {
   for (const rejection of report.rejected) console.error(`Row ${rejection.row}: ${rejection.errors.join('; ')}`)
   throw new Error('Import rejected. Previous generated data was not changed.')
  }
  const source = `// Private generated metadata. Regenerate with scripts/import-company-mappings.mjs.\nimport type { PrivateCompanyMapping } from '../domain/types'\nexport const companyMappings = ${JSON.stringify(report.mappings, null, 1)} satisfies PrivateCompanyMapping[]\n`
  await writeFile(`${output}.tmp`, source, 'utf8')
  await rename(`${output}.tmp`, output)
  console.log(`Generated ${output}`)
 } finally { await vite.close() }
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
 try { await main() } catch (error) { console.error(error.message); process.exitCode = 1 }
}

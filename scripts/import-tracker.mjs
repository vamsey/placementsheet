import ts from 'typescript'
import { createHash } from 'node:crypto'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

function literal(node) {
 if (ts.isStringLiteral(node) || ts.isNumericLiteral(node)) return ts.isNumericLiteral(node) ? Number(node.text) : node.text
 if (node.kind === ts.SyntaxKind.TrueKeyword) return true
 if (node.kind === ts.SyntaxKind.FalseKeyword) return false
 if (ts.isArrayLiteralExpression(node)) return node.elements.map(literal)
 if (ts.isObjectLiteralExpression(node)) {
  const result = Object.create(null)
  for (const entry of node.properties) {
   if (!ts.isPropertyAssignment(entry) || !entry.name || !('text' in entry.name)) throw new Error('Expected literal property')
   result[entry.name.text] = literal(entry.initializer)
  }
  return result
 }
 throw new Error('PLAN must contain only literal data; executable expressions are not allowed')
}

function slugify(title) {
 return title.toLowerCase().replace(/['’`]/g, '').replace(/[-–—/]/g, ' ').replace(/[^a-z0-9 ]+/g, '').trim().replace(/\s+/g, '-')
}

export function extractTracker(html) {
 let plan
 for (const match of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)) {
  const source = ts.createSourceFile('tracker.js', match[1], ts.ScriptTarget.Latest, true, ts.ScriptKind.JS)
  for (const statement of source.statements) {
   if (!ts.isVariableStatement(statement)) continue
   for (const declaration of statement.declarationList.declarations) {
    if (ts.isIdentifier(declaration.name) && declaration.name.text === 'PLAN') {
     if (plan !== undefined) throw new Error('Multiple PLAN declarations')
     if (source.parseDiagnostics.length || !declaration.initializer) throw new Error('Invalid literal PLAN')
     plan = literal(declaration.initializer)
    }
   }
  }
 }
 if (!Array.isArray(plan) || !plan.length) throw new Error('No literal PLAN array found')
 const ids = new Set()
 const sections = plan.map(week => {
  if (!week || typeof week.phase !== 'string' || !Number.isInteger(week.n) || typeof week.title !== 'string' || typeof week.load !== 'string' || !Array.isArray(week.days) || !week.days.length) throw new Error('Invalid section structure')
  if (ids.has(week.n)) throw new Error('Duplicate section number')
  ids.add(week.n)
  return {
   id: `section-${week.n}`, sourceWeek: week.n, phase: week.phase, title: week.title, sourceLoad: week.load, revisionOnly: week.revise === true,
   groups: week.days.map((day, dayIndex) => {
    if (!day || typeof day.d !== 'string' || !Array.isArray(day.items)) throw new Error('Invalid day/group')
    return { id: `w${week.n}d${dayIndex}`, label: day.d, items: day.items.map((raw, itemIndex) => {
     if (typeof raw !== 'string') throw new Error('Invalid item')
     const parts = raw.split('|')
     if (parts.length > 3) throw new Error('Invalid item encoding')
     const provider = parts[1]?.trim() || null
     if (provider && !['lc', 'gfg'].includes(provider)) throw new Error('Unsupported provider')
     const importance = (parts[0].match(/⭐/g) || []).length
     const title = parts[0].replace(/\s*⭐+\s*$/, '').trim()
     if (!title) throw new Error('Empty item title')
     const override = parts[2]?.trim() || null
     let link = null
     if (provider === 'lc') link = { url: `https://leetcode.com/problems/${slugify(override || title)}/`, kind: 'generated' }
     if (provider === 'gfg') {
      const query = override || title.replace(/\([^)]*\)/g, '').replace(/\s+/g, ' ').trim()
      // Preserve the source tracker destination, including its leading search backslash.
      link = { url: `https://duckduckgo.com/?q=${encodeURIComponent('\\' + query + ' practice site:geeksforgeeks.org')}`, kind: 'search' }
     }
     return { id: `w${week.n}d${dayIndex}i${itemIndex}`, title, sourceText: raw, importance, kind: provider ? 'practice' : 'study-task', provider, link }
    }) }
   })
  }
 })
 return {
  source: { file: 'index.html', title: html.match(/<title>([^<]*)<\/title>/i)?.[1] || 'Supplied tracker', sha256: createHash('sha256').update(html).digest('hex'), linksVerified: false },
  sections
 }
}

export function summarize(data) {
 const entries = data.sections.flatMap(s => s.groups.flatMap(g => g.items))
 const links = entries.filter(item => item.link)
 const destinations = new Set(links.map(item => item.link.url))
 return {
  source: data.source, phases: new Set(data.sections.map(s => s.phase)).size, sections: data.sections.length,
  groups: data.sections.reduce((n, s) => n + s.groups.length, 0), totalEntries: entries.length,
  practiceEntries: links.length, studyTasks: entries.length - links.length,
  leetcodeGeneratedLinks: links.filter(i => i.provider === 'lc').length,
  gfgSearchLinks: links.filter(i => i.provider === 'gfg').length,
  uniqueDestinations: destinations.size, repeatedDestinations: links.length - destinations.size,
  notes: ['No difficulty or company associations supplied.', 'Stars indicate source priority, not difficulty.', 'LeetCode paths are generated and unverified; GFG destinations are search results.', 'Combined exercises and repeated variants remain intact; practice entry count is not unique problem count.']
 }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
 if (!process.argv[2]) throw new Error('Usage: node scripts/import-tracker.mjs <source index.html>')
 const html = await readFile(process.argv[2], 'utf8')
 const data = extractTracker(html)
 const report = summarize(data)
 await mkdir('src/features/sheet', { recursive: true })
 await mkdir('data', { recursive: true })
 await writeFile('src/features/sheet/tracker.json', JSON.stringify(data, null, 2) + '\n')
 await writeFile('data/tracker-import-report.json', JSON.stringify(report, null, 2) + '\n')
 const outline = ['# Extracted tracker structure', '', 'Source folder: DSA_Tracker-main (index.html and README.md).', 'Original hierarchy and all entries retained. Links have not been verified online.', '', `Summary: ${report.phases} phases, ${report.sections} sections, ${report.groups} groups, ${report.practiceEntries} practice entries and ${report.studyTasks} study tasks.`, '']
 let phase
 for (const section of data.sections) {
  if (section.phase !== phase) { phase = section.phase; outline.push(`## ${phase}`, '') }
  outline.push(`### ${section.sourceWeek}. ${section.title}`, '', `Source load: ${section.sourceLoad}`, '')
  for (const group of section.groups) {
   outline.push(`#### ${group.label}`, '')
   for (const item of group.items) outline.push(`- ${item.title}${item.importance ? ' ' + '⭐'.repeat(item.importance) : ''}${item.link ? ` — [${item.provider === 'gfg' ? 'GFG search' : 'LeetCode (generated)'}](${item.link.url})` : ' — study task'}`)
   outline.push('')
  }
 }
 await writeFile('data/tracker-structure.md', outline.join('\n') + '\n')
 console.log(JSON.stringify(report, null, 2))
}

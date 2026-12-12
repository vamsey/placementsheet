import { writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { createServer } from 'vite'

const columns = ['id', 'title', 'topic', 'subtopic', 'difficulty', 'leetcodeUrl', 'gfgUrl']

export function csvCell(value) {
 const text = String(value ?? '')
 return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}

async function exportCatalog() {
 const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
 const outputPath = resolve(repoRoot, 'catalog-export.csv')
 const vite = await createServer({ root: repoRoot, appType: 'custom', logLevel: 'error', server: { middlewareMode: true } })

 try {
  const [{ buildCurriculum }, { difficultyOf }] = await Promise.all([
   vite.ssrLoadModule('/src/features/admin/questions.ts'),
   vite.ssrLoadModule('/src/features/sheet/difficulty.ts'),
  ])
  const rows = buildCurriculum([]).flatMap(topic => topic.groups.flatMap(subtopic => subtopic.items.map(question => {
   const links = [
    ...(question.link ? [{ provider: question.provider, url: question.link.url }] : []),
    ...question.additionalLinks,
   ]
   return {
    id: question.id,
    title: question.title,
    topic: topic.title,
    subtopic: subtopic.label,
    difficulty: difficultyOf(question),
    leetcodeUrl: links.find(link => link.provider === 'lc')?.url ?? '',
    gfgUrl: links.find(link => link.provider === 'gfg')?.url ?? '',
   }
  })))

  if (rows.length !== 491) throw new Error(`Expected 491 questions, received ${rows.length}.`)
  const csv = [columns.join(','), ...rows.map(row => columns.map(column => csvCell(row[column])).join(','))].join('\n')
  await writeFile(outputPath, csv, 'utf8')
  console.log(`Exported ${rows.length} rows to ${outputPath}`)
 } finally {
  await vite.close()
 }
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) await exportCatalog()

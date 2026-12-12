import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { promisify } from 'node:util'
import test from 'node:test'

const execFileAsync = promisify(execFile)

test('exports the complete sheet catalog as valid CSV', async () => {
 const { csvCell } = await import('./export-catalog.mjs')
 assert.equal(csvCell('plain'), 'plain')
 assert.equal(csvCell('comma, quote " and\nnewline'), '"comma, quote "" and\nnewline"')

 const { stdout } = await execFileAsync(process.execPath, ['scripts/export-catalog.mjs'])
 assert.match(stdout, /491/)

 const csv = await readFile('catalog-export.csv', 'utf8')
 assert.equal(csv.split(/\r?\n/)[0], 'id,title,topic,subtopic,difficulty,leetcodeUrl,gfgUrl')
 assert.equal(csv.match(/^/gm)?.length, 492)
})

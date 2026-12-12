import { readFile, writeFile } from 'node:fs/promises'
const catalogs = JSON.parse(await readFile('server/catalogs.json','utf8'))
const worker = await readFile('server/worker.js','utf8')
await writeFile('dist/client/_worker.js', 'const catalogs = '+JSON.stringify(catalogs)+';\n'+worker)

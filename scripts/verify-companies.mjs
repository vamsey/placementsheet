import { createServer } from 'vite'
import { chromium } from 'playwright-core'
import AxeBuilder from '@axe-core/playwright'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'

const server = await createServer({ server: { host: '127.0.0.1', port: 5195, strictPort: true } })
await server.listen()

const executablePath = process.env.CHROME_PATH || [
 'C:/Program Files/Google/Chrome/Application/chrome.exe',
 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(existsSync)
if (!executablePath) throw new Error('Set CHROME_PATH to an installed Chrome or Edge executable.')

const browser = await chromium.launch({ executablePath, headless: true })
const context = await browser.newContext()
const page = await context.newPage()
const { companies } = await server.ssrLoadModule('/src/data/companies.ts')
const expectedTcsCount = companies.find(company => company.id === 'tcs').questionRefs.length
const report = { accessibility: [], browserErrors: [], failedRequests: [] }
page.on('pageerror', error => report.browserErrors.push(String(error)))
page.on('requestfailed', request => report.failedRequests.push({ url: request.url(), error: request.failure()?.errorText }))
await mkdir('verification/companies', { recursive: true })

async function inspect(name) {
 for (const width of [320, 768, 1440]) {
  await page.setViewportSize({ width, height: 950 })
  await page.waitForFunction(() => document.documentElement.clientWidth === innerWidth)
  const overflow = await page.evaluate(() => ({ viewport: innerWidth, document: document.documentElement.scrollWidth }))
  assert(overflow.document <= overflow.viewport, `Horizontal overflow in ${name} at ${width}px: ${JSON.stringify(overflow)}`)
  const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
  report.accessibility.push({ name, width, violations: axe.violations.map(violation => ({ id: violation.id, nodes: violation.nodes.map(node => ({ target: node.target, summary: node.failureSummary })) })) })
  await page.screenshot({ path: `verification/companies/${name}-${width}.png`, fullPage: true })
 }
}

try {
 await page.goto('http://127.0.0.1:5195/companies', { waitUntil: 'networkidle' })
 await page.evaluate(() => document.fonts.ready)
 assert.equal(await page.getByRole('heading', { name: 'Company-wise DSA preparation', exact: true }).count(), 1)
 assert.equal(await page.locator('.company-card').count(), 9)
 assert.equal(await page.getByRole('link', { name: 'Explore TCS DSA preparation', exact: true }).getAttribute('href'), '/companies/tcs')
 assert.match(await page.locator('main').innerText(), /reported by candidates/i)
 await inspect('directory')

 await page.getByRole('link', { name: 'Explore TCS DSA preparation', exact: true }).click()
 await page.waitForURL('**/companies/tcs')
 await page.getByRole('heading', { name: 'Unlock the TCS catalog', exact: true }).waitFor()
 assert.equal(await page.locator('.company-question-list > li').count(), 0)
 assert.equal(await page.getByRole('link', { name: 'Explore Premium' }).getAttribute('href'), '/#premium')
 await inspect('tcs-locked')

 await page.goto('http://127.0.0.1:5195/companies/tcs?preview=premium')
 await page.getByText('Development preview', { exact: true }).waitFor()
 assert.equal(await page.getByRole('heading', { name: 'TCS DSA questions', exact: true }).count(), 1)
 assert.equal(await page.locator('.company-question-list > li').count(), expectedTcsCount)
 assert.equal(await page.getByText('No reviewed questions yet', { exact: true }).count(), expectedTcsCount ? 0 : 1)
 assert.equal(await page.getByRole('progressbar', { name: 'TCS question progress', exact: true }).getAttribute('value'), '0')
 assert.equal(await page.getByLabel('Topic', { exact: true }).count(), 1)
 assert.equal(await page.getByLabel('Difficulty', { exact: true }).count(), 1)
 assert.equal(await page.getByLabel('Frequency', { exact: true }).count(), 1)
 assert.equal(await page.getByLabel('Status', { exact: true }).count(), 1)
 assert.match(await page.locator('main').innerText(), /candidate reports reviewed by PlacementSheet/i)
 await inspect('tcs')

 for (const [path, heading, name] of [['/', /Company-specific DSA questions/i, 'landing'], ['/sheet', 'A–Z DSA sheet', 'sheet'], ['/admin', /Question manager/, 'admin']]) {
  await page.goto(`http://127.0.0.1:5195${path}`)
  await page.getByRole('heading', { level: 1, name: heading }).waitFor()
  await inspect(name)
 }

 await page.goto('http://127.0.0.1:5195/companies/not-a-company')
 await page.getByRole('heading', { name: 'Company page not found', exact: true }).waitFor()
 assert.equal(await page.getByRole('heading', { name: 'Company page not found', exact: true }).count(), 1)
 await inspect('not-found')

 assert.equal(report.browserErrors.length, 0, report.browserErrors.join('\n'))
 assert.equal(report.failedRequests.length, 0, JSON.stringify(report.failedRequests))
 await writeFile('verification/companies/report.json', JSON.stringify(report, null, 2))
 assert(report.accessibility.every(result => result.violations.length === 0), 'Accessibility violations; see verification/companies/report.json')
 console.log(`PASS company mappings, all touched routes, ${report.accessibility.length} responsive accessibility checks`)
} finally {
 await browser.close()
 await server.close()
}

import { chromium } from 'playwright-core'
import AxeBuilder from '@axe-core/playwright'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'

const base = process.env.TEST_URL || 'http://127.0.0.1:4180'
const out = 'verification/sheet'
await mkdir(out, { recursive: true })
const executablePath = process.env.CHROME_PATH || ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
if (!executablePath) throw new Error('Set CHROME_PATH to an installed browser')
const browser = await chromium.launch({ executablePath, headless: true })
const context = await browser.newContext({ viewport: { width: 1440, height: 960 } })
const page = await context.newPage()
page.setDefaultTimeout(8000)
const report = { checks: [], errors: [], failedRequests: [], screenshots: [], accessibility: [] }
page.on('pageerror', error => report.errors.push(String(error)))
page.on('requestfailed', request => report.failedRequests.push(request.url()))
async function check(name, run) {
 try { await run(); report.checks.push({ name, passed: true }); console.log(`PASS ${name}`) }
 catch (error) { report.checks.push({ name, passed: false, error: String(error) }); console.error(`FAIL ${name}: ${error}`) }
}
try {
 await page.goto(`${base}/sheet`, { waitUntil: 'networkidle' })
 await check('Topic/subtopic hierarchy contains all supplied questions and no calendar tasks', async () => {
  assert.equal(await page.locator('.sheet-section').count(), 23)
  assert.equal(await page.locator('.sheet-item').count(), 491)
  assert.equal(await page.getByText(/\bDay\s+\d|\bWeek\s+\d|Consolidation|Revision Protocol/i).count(), 0)
  assert.deepEqual(await page.locator('.sheet-section > summary .sheet-section-title > span').allTextContents(), ['Foundations', 'Arrays', 'Strings', 'Hashing', 'Sorting', 'Two Pointers', 'Sliding Window', 'Linked Lists', 'Stacks & Queues', 'Binary Search', 'Recursion & Backtracking', 'Binary Trees', 'Binary Search Trees', 'Heaps & Priority Queues', 'Intervals', 'Greedy Algorithms', 'Graphs', 'Advanced Graphs', 'Dynamic Programming', 'Tries', 'Bit Manipulation', 'Maths & Geometry', 'Advanced String Algorithms'])
  assert.equal(await page.locator('a.sheet-provider.lc').count(), 350)
  assert.equal(await page.locator('a.sheet-provider.gfg').count(), 141)
  await page.locator('summary[data-subtopic="beginner-2"]').click()
  assert(await page.getByRole('link', { name: 'GeeksforGeeks: Count digits', exact: true }).locator('img').evaluate(image => image.complete && image.naturalWidth > 0))
  assert(await page.getByRole('link', { name: 'LeetCode: Check palindrome', exact: true }).locator('img').evaluate(image => image.complete && image.naturalWidth > 0))
 })
 await check('Search is removed and topic filters/reset recover', async () => {
  assert.equal(await page.getByRole('searchbox').count(), 0)
  await page.getByLabel('Topic section', { exact: true }).selectOption('arrays')
  assert(await page.getByText('2Sum', { exact: true }).isVisible())
  await page.getByLabel('Topic section', { exact: true }).selectOption('beginner')
  assert(await page.getByText('Count digits', {exact:true}).isVisible())
  await page.getByRole('button', { name: 'Reset filters' }).click()
  assert.equal(await page.locator('.sheet-item').count(), 491)
  await page.getByLabel('Practice destination', { exact: true }).selectOption('gfg')
  assert.equal(await page.locator('.sheet-item').count(), 141)
  await page.getByRole('button', { name: 'Reset filters' }).click()
 })
 await check('Difficulty badges and combined difficulty filters use verified counts and reset correctly', async () => {
  assert.equal(await page.locator('.sheet-difficulty.easy').count(), 137)
  assert.equal(await page.locator('.sheet-difficulty.medium').count(), 293)
  assert.equal(await page.locator('.sheet-difficulty.hard').count(), 61)
  assert.equal(await page.locator('.sheet-difficulty.unrated').count(), 0)
  await page.getByLabel('Difficulty', { exact: true }).selectOption('Hard')
  assert.equal(await page.locator('.sheet-item').count(), 61)
  await page.getByLabel('Practice destination', { exact: true }).selectOption('gfg')
  assert.equal(await page.locator('.sheet-item').count(), 8)
  await page.getByRole('button', { name: 'Reset filters' }).click()
  assert.equal(await page.getByLabel('Difficulty', { exact: true }).inputValue(), '')
  assert.equal(await page.locator('.sheet-item').count(), 491)
 })
 await check('Question ticks update topic/subtopic bars without bulk controls or changing filtered totals', async () => {
  assert.equal(await page.getByRole('checkbox', { name: /Complete subtopic/ }).count(), 0)
  const bar = page.getByRole('progressbar', { name: 'Foundations question progress', exact: true })
  const sub = page.getByRole('progressbar', { name: 'Foundations: Basic Maths question progress', exact: true })
  assert.equal(await bar.getAttribute('max'), '19')
  await page.getByRole('checkbox', { name: 'Mark Count digits complete', exact: true }).check()
  assert.equal(await bar.getAttribute('value'), '1')
  assert.equal(await sub.getAttribute('value'), '1')
  await page.getByLabel('Topic section', { exact: true }).selectOption('beginner')
  assert.equal(await bar.getAttribute('max'), '19')
  assert.equal(await sub.getAttribute('max'), '7')
  await page.getByRole('checkbox', { name: 'Mark Count digits complete', exact: true }).uncheck()
  assert.equal(await bar.getAttribute('value'), '0')
  await page.getByRole('button', { name: 'Reset filters' }).click()
  assert.equal(await page.locator('.sheet-section summary').first().locator('.sheet-chevron').count(), 1)
  assert.equal(await page.locator('.sheet-subtopic summary').first().evaluate(el => getComputedStyle(el, '::after').content), 'none')
 })
 await check('Existing question progress survives regrouping and refresh without counting hidden study tasks', async () => {
  await page.getByRole('checkbox', { name: 'Mark Count digits complete', exact: true }).check()
  assert(await page.getByText('1 of 491 questions complete').isVisible())
  await page.reload({ waitUntil: 'networkidle' })
  await page.locator('summary[data-subtopic="beginner-2"]').click()
  assert(await page.getByRole('checkbox', { name: 'Mark Count digits complete', exact: true }).isChecked())
  await page.getByRole('checkbox', { name: 'Hide completed' }).check()
  assert.equal(await page.getByText('Count digits', { exact: true }).count(), 0)
  await page.getByRole('checkbox', { name: 'Hide completed' }).uncheck()
 })
 await check('New NeetCode questions retain checked state after refresh', async () => {
  await page.getByRole('button', {name:'Expand all'}).click()
  await page.getByRole('checkbox', { name: 'Mark Contains Duplicate complete', exact: true }).check()
  const link = page.getByRole('link', { name: 'LeetCode: Contains Duplicate', exact: true })
  assert.equal(await link.getAttribute('href'), 'https://leetcode.com/problems/contains-duplicate/')
  await page.reload({ waitUntil: 'networkidle' })
  await page.getByRole('button', {name:'Expand all'}).click()
  assert(await page.getByRole('checkbox', { name: 'Mark Contains Duplicate complete', exact: true }).isChecked())
  await page.getByRole('button', { name: 'Reset filters' }).click()
 })
 await check('Native section controls work by keyboard and expand/collapse all', async () => {
  await page.getByRole('button', { name: 'Collapse all' }).click()
  assert.equal(await page.locator('details[open]').count(), 0)
  const summary = page.locator('summary').first()
  await summary.focus()
  await page.keyboard.press('Enter')
  assert.equal(await page.locator('.sheet-section[open]').count(), 1)
  await page.keyboard.press('Space')
  assert.equal(await page.locator('details[open]').count(), 0)
  await page.getByRole('button', { name: 'Expand all' }).click()
  assert.equal(await page.locator('.sheet-section[open]').count(), 23)
  assert.equal(await page.locator('.sheet-subtopic:not([open])').count(), 0)
 })

 await check('Practice links preserve source destinations and have safe new-tab attributes', async () => {
  const lc = page.getByRole('link', { name: 'LeetCode: Check palindrome', exact: true })
  assert.equal(await lc.getAttribute('href'), 'https://leetcode.com/problems/palindrome-number/')
  assert.equal(await lc.getAttribute('rel'), 'noopener noreferrer')
  assert.match(await page.getByRole('link', { name: 'GeeksforGeeks: Count digits', exact: true }).getAttribute('href'), /^https:\/\/duckduckgo.com\//)
 })
 for (const width of [1440, 768, 390, 320]) {
  await page.setViewportSize({ width, height: 960 })
  await check(`No horizontal overflow at ${width}px`, async () => {
   assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1))
  })
  if ([1440, 390].includes(width)) {
   await page.evaluate(() => window.scrollTo(0, 0))
   const screenshot = `${out}/sheet-${width}.png`
   await page.screenshot({ path: screenshot })
   report.screenshots.push(screenshot)
   await page.locator('details').first().scrollIntoViewIfNeeded()
   const entriesScreenshot = `${out}/sheet-entries-${width}.png`
   await page.screenshot({ path: entriesScreenshot })
   report.screenshots.push(entriesScreenshot)
   await check(`Accessibility scan at ${width}px`, async () => {
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
    report.accessibility.push({ width, violations: results.violations })
    assert.equal(results.violations.length, 0, JSON.stringify(results.violations.map(v => ({ id: v.id, targets: v.nodes.map(n => n.target) }))))
   })
  }
 }
 await check('Landing links to sheet; direct sheet refresh and browser back work', async () => {
  await page.setViewportSize({ width: 1440, height: 960 })
  await page.goto(base, { waitUntil: 'networkidle' })
  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'DSA sheet', exact: true }).click()
  assert(await page.getByRole('heading', { name: 'A–Z DSA sheet', exact: true }).isVisible())
  await page.goBack({ waitUntil: 'networkidle' })
  assert(await page.getByRole('heading', { level: 1, name: /make practice second nature/i }).isVisible())
 })
 await check('No runtime errors or failed asset loads', async () => {
  assert.deepEqual(report.errors, [])
  assert.deepEqual(report.failedRequests, [])
 })
} finally {
 await browser.close()
 await writeFile(`${out}/report.json`, JSON.stringify(report, null, 2))
}
if (report.checks.some(check => !check.passed)) process.exitCode = 1


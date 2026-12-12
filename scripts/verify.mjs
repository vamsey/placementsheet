import { chromium } from 'playwright-core'
import AxeBuilder from '@axe-core/playwright'
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import path from 'node:path'

const base = process.env.TEST_URL || 'http://127.0.0.1:5173'
const out = path.resolve('verification/landing')
await mkdir(out, { recursive: true })
const executablePath = process.env.CHROME_PATH || ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
if (!executablePath) throw new Error('Set CHROME_PATH to an installed Chrome or Edge executable.')
const browser = await chromium.launch({ executablePath, headless: true })
const results = { base, checks: [], screenshots: [], browserErrors: [], failedRequests: [], externalRequests: [], viewports: [], accessibility: [] }
async function check(name, fn) {
 try { await fn(); results.checks.push({ name, passed: true }); console.log(`PASS ${name}`) }
 catch (error) { results.checks.push({ name, passed: false, error: String(error) }); console.error(`FAIL ${name}: ${error}`); if(typeof page!=='undefined') await page.keyboard.press('Escape').catch(()=>{}) }
}
function watch(page) {
 page.on('pageerror', e => results.browserErrors.push(String(e)))
 page.on('requestfailed', r => results.failedRequests.push({ url: r.url(), error: r.failure()?.errorText }))
 page.on('request', r => { const u = new URL(r.url()); if (u.protocol.startsWith('http') && !['127.0.0.1', 'localhost'].includes(u.hostname)) results.externalRequests.push(u.href) })
}
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
const page = await context.newPage()
page.setDefaultTimeout(8000)
watch(page)
try {
 await page.goto(base, { waitUntil: 'networkidle' })
 await page.evaluate(() => document.fonts.ready)
 await check('Self-hosted display font is actually loaded', async () => {
  assert(await page.evaluate(() => [...document.fonts].some(f => f.family.includes('Schibsted') && f.status === 'loaded')))
 })
 await check('Search, topic filters, empty state and reset', async () => {
  const p = page.getByRole('region', { name: /a clearer path through DSA/i })
  await p.getByRole('searchbox').fill('window')
  assert.equal(await p.locator('tbody tr').count(), 1)
  assert.equal(await p.getByText('Longest unique window', { exact: true }).count(), 1)
  await p.getByRole('searchbox').fill('')
  await p.getByLabel('Topic', { exact: true }).selectOption('Arrays')
  assert.equal(await p.locator('tbody tr').count(), 2)
  await p.getByRole('searchbox').fill('no-match-zzzz')
  assert(await p.getByText('No questions match those filters.').isVisible())
  await p.getByRole('button', { name: 'Reset filters' }).click()
  assert.equal(await p.locator('tbody tr').count(), 8)
 })
 await check('Company controls and catalog stay in sync', async () => {
  await page.getByRole('region', { name: /a direction, not a guess/i }).getByRole('button', { name: 'Amazon', exact: true }).click()
  assert.equal(await page.getByLabel('Company route', { exact: true }).inputValue(), 'Amazon')
  assert.equal(await page.locator('tbody tr').count(), 4)
  await page.getByLabel('Company route', { exact: true }).selectOption('All companies')
 })
 await check('Attempt dialog choices meet WCAG contrast at rest, on hover and when selected', async () => {
  await page.getByRole('button', { name: 'Record attempt for Pair sum', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Pair sum', exact: true })
  await dialog.waitFor({ state: 'visible' })
  const choice = dialog.locator('.outcome-control button[aria-pressed="false"]').first()
  for (const state of ['rest', 'hover', 'selected']) {
   if (state === 'hover') await choice.hover()
   if (state === 'selected') {
    await choice.click()
    await dialog.getByRole('heading').hover()
   }
   // Let the native dialog's entrance animation finish before axe samples contrast.
   await page.waitForTimeout(300)
   const styles = await dialog.locator('.outcome-control button').evaluateAll(buttons => buttons.map(button => {
    const css = getComputedStyle(button)
    return { text: button.textContent, selected: button.getAttribute('aria-pressed'), color: css.color, background: css.backgroundColor }
   }))
   const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
   results.accessibility.push({ scope: 'attempt-dialog', state, styles, violations: axe.violations })
   assert.equal(axe.violations.length, 0, JSON.stringify({ state, styles, violations: axe.violations.map(v => ({ id: v.id, nodes: v.nodes.map(n => ({ target: n.target, summary: n.failureSummary })) })) }))
   const selected = styles.filter(button => button.selected === 'true')
   assert.equal(selected.length, 1)
   assert.equal(selected[0].color, 'rgb(240, 242, 233)')
   assert.equal(selected[0].background, 'rgb(44, 50, 43)')
  }
  await page.keyboard.press('Escape')
 })
 await check('Attempt dialog saves an honest local result, traps focus and closes with Escape', async () => {
  const trigger = page.getByRole('button', { name: 'Record attempt for Pair sum', exact: true })
  await trigger.click()
  const dialog = page.getByRole('dialog', { name: 'Pair sum', exact: true })
  await dialog.waitFor({ state: 'visible' })
  for (let i = 0; i < 12; i++) { await page.keyboard.press('Tab'); assert(await page.evaluate(() => !!document.activeElement?.closest('dialog'))) }
  await dialog.getByRole('button', { name: 'Solved with hints', exact: true }).click()
  await dialog.getByLabel('Mistake note').fill('Remember the lookup order.')
  await dialog.getByRole('button', { name: 'Save demo attempt' }).click()
  const edit = page.getByRole('button', { name: 'Edit attempt for Pair sum', exact: true })
  assert.equal(await edit.getAttribute('aria-pressed'), 'true')
  await edit.click()
  assert.equal(await dialog.getByLabel('Mistake note').inputValue(), 'Remember the lookup order.')
  await page.keyboard.press('Escape')
  assert.equal(await page.getByRole('dialog').count(), 0)
  assert(await edit.evaluate(el => document.activeElement === el))
 })
 await check('Every time budget uses only real sample effort and stays inside capacity', async () => {
  const p = page.getByRole('region', { name: /fit prep into your day/i })
  for (const budget of [15, 30, 60]) {
   await p.getByRole('button', { name: `${budget} min`, exact: true }).click()
   const progress = p.getByRole('progressbar')
   const used = Number(await progress.getAttribute('aria-valuenow'))
   assert.equal(Number(await progress.getAttribute('aria-valuemax')), budget)
   const sum = await p.locator('.plan-item > span').evaluateAll(els => els.reduce((n, el) => n + parseInt(el.textContent), 0))
   assert.equal(used, sum); assert(used > 0 && used <= budget)
  }
  await p.getByRole('button', { name: '30 min', exact: true }).click()
 })
 await check('Revision outcomes are transparent and distinct', async () => {
  const p = page.getByRole('region', { name: 'Make it stick.' })
  for (const [name, days] of [['Solved independently', 7], ['Solved with hints', 3], ['Could not solve', 1]]) {
   await p.getByRole('button', { name, exact: true }).click()
   assert(await p.getByText(`In about ${days} ${days === 1 ? 'day' : 'days'}`, { exact: true }).isVisible())
  }
  await p.getByRole('button', { name: 'Solved with hints', exact: true }).click()
 })
 await check('Membership details do not simulate checkout', async () => {
  await page.getByRole('button', { name: 'View membership details' }).click()
  const dialog = page.getByRole('dialog', { name: 'The planned founding plan' })
  assert(await dialog.getByText(/payments are not open/i).isVisible())
  assert.equal(await dialog.locator('input').count(), 0)
  const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  results.accessibility.push({ scope: 'membership-dialog', violations: axe.violations })
  assert.equal(axe.violations.length, 0)
  await page.keyboard.press('Escape')
 })
 await check('FAQ expands an honest company-data answer', async () => {
  const question = page.getByRole('button', { name: 'Are the company tags verified?' })
  await question.click()
  assert.equal(await question.getAttribute('aria-expanded'), 'true')
  assert(await page.getByText(/company-question claims must be sourced/i).isVisible())
  await question.click()
 })
 await page.reload({ waitUntil: 'networkidle' })
 await check('Refreshing clears demo attempts and never implies remote persistence', async () => {
  assert.equal(await page.getByRole('button', { name: 'Record attempt for Pair sum', exact: true }).count(), 1)
 })
 for (const [width, height] of [[1440,900],[1024,768],[768,1024],[390,844],[320,812]]) {
  await page.setViewportSize({ width, height })
  await page.evaluate(() => window.scrollTo(0,0))
  await page.waitForTimeout(1100)
  await check(`No overflow or long marketing headings at ${width}px`, async () => {
   const m = await page.evaluate(() => ({ width: innerWidth, scrollWidth: document.documentElement.scrollWidth, headings: [...document.querySelectorAll('h1,h2,h3')].filter(e => !e.closest('[data-ui]')).map(e => {const walker=document.createTreeWalker(e,NodeFilter.SHOW_TEXT);const tops=[];let node;while((node=walker.nextNode())){if(!node.textContent.trim())continue;const range=document.createRange();range.selectNodeContents(node);for(const rect of range.getClientRects()){if(rect.width>0&&rect.height>0&&!tops.some(t=>Math.abs(t-rect.top)<2))tops.push(rect.top)}}return {text:e.textContent,lines:tops.length}}) }))
   results.viewports.push({ width, height, ...m })
   assert(m.scrollWidth <= width + 1)
   assert(m.headings.every(h => h.lines <= 2), JSON.stringify(m.headings.filter(h => h.lines > 2)))
  })
  if ([1440,768,390].includes(width)) {
   const file = path.join(out, `landing-${width}.png`)
   await page.screenshot({ path: file, fullPage: true })
   results.screenshots.push(file)
   const fold = path.join(out, `fold-${width}.png`)
   await page.screenshot({ path: fold }); results.screenshots.push(fold)
  }
  if ([1440,390].includes(width)) await check(`WCAG axe scan at ${width}px`, async () => {
   const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
   results.accessibility.push({ width, violations: axe.violations })
   assert.equal(axe.violations.length, 0, JSON.stringify(axe.violations.map(v => ({ id:v.id, nodes:v.nodes.map(n => n.target) }))))
  })
 }
 await page.setViewportSize({ width:390,height:844 })
 await check('Mobile navigation opens, follows an anchor and closes', async () => {
  await page.getByRole('button', { name:'Open menu' }).click()
  const nav = page.getByRole('navigation', { name:'Main navigation' })
  assert(await nav.isVisible())
  await nav.getByRole('link', { name:'Company prep',exact:true }).click()
  assert.equal(await page.getByRole('button', { name:'Open menu' }).getAttribute('aria-expanded'), 'false')
  assert(!(await nav.isVisible()))
 })
 await check('All in-page links point at real targets', async () => {
  const missing = await page.locator('a[href^="#"]').evaluateAll(els => els.map(a => a.getAttribute('href')).filter(h => h.length > 1 && !document.getElementById(h.slice(1))))
  assert.deepEqual(missing, [])
 })
 const reducedContext = await browser.newContext({ viewport:{ width:390,height:844 }, reducedMotion:'reduce' })
 const reduced = await reducedContext.newPage()
 watch(reduced)
 await check('Reduced motion leaves content readable and stops animation', async () => {
  await reduced.goto(base, { waitUntil:'networkidle' })
  assert(await reduced.getByRole('heading', { level:1 }).isVisible())
  assert.equal(await reduced.evaluate(() => document.getAnimations().filter(a => a.playState === 'running').length), 0)
  const file = path.join(out,'reduced-motion-390.png'); await reduced.screenshot({path:file,fullPage:true}); results.screenshots.push(file)
 })
 await check('Reduced motion disables smooth document scrolling', async () => {
  assert.equal(await reduced.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior), 'auto')
 })
 await reduced.close()
 await check('No browser errors, failed asset requests or external data calls', async () => {
  assert.deepEqual(results.browserErrors, [])
  assert.deepEqual(results.failedRequests, [])
  assert.deepEqual(results.externalRequests, [])
 })
} finally {
 await browser.close()
 await writeFile(path.join(out,'report.json'), JSON.stringify(results,null,2))
 console.log(`Report: ${path.join(out,'report.json')}`)
}
if (results.checks.some(c => !c.passed)) process.exitCode = 1

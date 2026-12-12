import { createServer } from 'vite'
import { chromium } from 'playwright-core'
import AxeBuilder from '@axe-core/playwright'
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
const server = await createServer({ server: {host:'127.0.0.1',port:5192,strictPort:true} }); await server.listen()
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true })
const context = await browser.newContext(); const page = await context.newPage()
const errors=[]; page.on('pageerror', e=>errors.push(String(e)))
await mkdir('verification/redesign',{recursive:true})
const results=[]
try {
 for (const route of ['/', '/sheet']) {
  for (const width of [320,768,1024,1440]) {
   await page.setViewportSize({width,height:1000})
   await page.goto('http://127.0.0.1:5192'+route)
   await page.evaluate(()=>document.fonts.ready)
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth), `Overflow ${route} ${width}`)
   await page.screenshot({path:`verification/redesign/${route==='/'?'landing':'sheet'}-${width}.png`,fullPage:width===1440})
   const axe=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze()
   results.push({route,width,violations:axe.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))}))})
   console.log(route,width,'violations',axe.violations.length)
  }
 }
 assert.equal(await page.getByRole('searchbox').count(),0)
 assert.equal(await page.locator('.sheet-sidebar').count(),0)
 const companies = page.getByRole('complementary',{name:'Company collections'})
 assert.equal(await companies.locator('.company-entry').count(),12)
 assert.deepEqual(await companies.locator('.company-question-count').allTextContents(),Array(12).fill('0'))
 await companies.getByRole('button',{name:'Google, 0 questions'}).click()
 assert(await companies.getByRole('status').getByText('Google questions are coming soon.',{exact:true}).isVisible())
 assert.equal(await page.locator('.sheet-item').count(),491)
 assert.equal(await page.locator('.sheet-difficulty.unrated').count(),0)
 await page.getByLabel('Topic section',{exact:true}).selectOption('arrays')
 assert(await page.getByText('2Sum',{exact:true}).isVisible())
 await page.getByRole('button',{name:'Reset filters'}).click()
 assert.equal(await page.locator('.sheet-item').count(),491)
 await page.getByRole('button',{name:'Expand all'}).click()
 await page.getByRole('checkbox',{name:'Mark Count digits complete',exact:true}).check()
 await page.reload()
 await page.getByRole('button',{name:'Expand all'}).click()
 assert(await page.getByRole('checkbox',{name:'Mark Count digits complete',exact:true}).isChecked())
 await page.getByRole('checkbox',{name:'Hide completed'}).check()
 assert.equal(await page.getByRole('checkbox',{name:'Mark Count digits complete',exact:true}).count(),0)
 assert.equal(errors.length,0)
 await writeFile('verification/redesign/report.json',JSON.stringify({results,errors},null,2))
 assert(results.every(r=>r.violations.length===0),'Accessibility violations; see report')
 console.log('PASS responsive layouts, topic navigation, search removal, persistence, hide completed and accessibility')
} finally { await browser.close(); await server.close() }

import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { chromium } from 'playwright-core'
import worker from '../dist/server/index.js'
import counts from '../src/data/companyCounts.json' with {type:'json'}

const db = new DatabaseSync(':memory:')
db.exec(readFileSync('drizzle/0000_launch_claims.sql','utf8'))
const env = {DB:{prepare(sql) {
 const statement = db.prepare(sql)
 return {bind(user) { return {run:() => statement.run(user), first:() => statement.get(user)} }}
}}}
const executablePath = process.env.CHROME_PATH || ['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
const browser = await chromium.launch({executablePath})
try {
 const page = await browser.newPage({viewport:{width:390,height:844}})
 const origin = 'https://placement.test'
 let user = ''
 await page.route(origin + '/**', async route => {
  const req = route.request()
  const url = new URL(req.url())
  if (url.pathname === '/signin-with-chatgpt') {
   user = 'test-user'
   return route.fulfill({status:302,headers:{location:url.searchParams.get('return_to')}})
  }
  const headers = await req.allHeaders()
  if (user) headers['oai-authenticated-user-id'] = user
  const result = await worker.fetch(new Request(url,{method:req.method(),headers}),env)
  await route.fulfill({status:result.status,headers:Object.fromEntries(result.headers),body:Buffer.from(await result.arrayBuffer())})
 })
 await page.goto(origin + '/sheet')
 await page.locator('a[href="/companies/tcs"]').first().click()
 await page.getByRole('link',{name:'Sign in to claim free Premium'}).click()
 await page.getByRole('button',{name:'Preview email registration'}).click()
 assert.equal(await page.getByLabel('Name',{exact:true}).isDisabled(),true)
 for (const width of [320,1440,390]) {
  await page.setViewportSize({width,height:850})
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth),true)
 }
 await page.getByRole('button',{name:'Dark mode'}).click()
 await page.getByRole('link',{name:'Continue with ChatGPT'}).click()
 await page.getByRole('button',{name:'Claim free Premium'}).click()
 for (const [slug,count] of Object.entries(counts)) {
  await page.goto(origin + '/companies/' + slug)
  await page.getByText('Showing ' + count + ' of ' + count,{exact:true}).waitFor()
  assert.equal(await page.locator('.company-question-list > li').count(),count)
  assert.equal(await page.locator('.sheet-app').getAttribute('data-theme'),'dark')
  assert.equal(await page.getByLabel('Order',{exact:true}).inputValue(),'')
 }
 const claim = () => worker.fetch(new Request(origin+'/api/premium/claim',{method:'POST',headers:{origin,'oai-authenticated-user-id':user}}),env)
 assert.equal((await claim()).status,200)
 assert.equal(db.prepare('SELECT count(*) AS total FROM launch_claims').get().total,1)
 user = 'other-user'
 await page.reload()
 await page.getByRole('button',{name:'Claim free Premium'}).waitFor()
 user = ''
 await page.reload()
 await page.getByRole('link',{name:'Sign in to claim free Premium'}).waitFor()
 assert.equal(await page.locator('.company-question-list').count(),0)
 console.log('Verified the anonymous sheet, sign-in return, persistent claim, all nine full catalogs, and account isolation.')
} finally { await browser.close(); db.close() }

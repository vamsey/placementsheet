import {it, expect, vi, afterEach} from 'vitest'
import worker,{authorize} from './worker.js'
const request = new Request('https://placementsheet.pages.dev/api/companies/tcs',{headers:{authorization:'Bearer test'}})
afterEach(()=>vi.unstubAllGlobals())
it('refuses old claim and unauthenticated requests',async()=>{
 expect((await worker.fetch(new Request('https://placementsheet.pages.dev/api/premium/claim',{method:'POST'}))).status).toBe(405)
 expect((await authorize(new Request(request.url),'tcs')).status).toBe(401)
})
it.each([[false,200,401],[true,403,403],[true,200,200],[true,500,503]])('checks verification and catalog authorization %s %s',async(confirmed,packStatus,status)=>{
 const api=vi.fn().mockResolvedValueOnce(Response.json({id:'a',email_confirmed_at:confirmed})).mockResolvedValueOnce(Response.json(['private'],{status:packStatus}))
 vi.stubGlobal('fetch',api)
 const response=await authorize(request,'amazon')
 expect(response.status).toBe(status)
 expect(await response.json()).toEqual(status===200?{ids:['private']}:{})
 expect(api).toHaveBeenCalledTimes(confirmed?2:1)
 if(confirmed)expect(api).toHaveBeenLastCalledWith(expect.stringContaining('/rpc/ps_pack'),expect.objectContaining({body:JSON.stringify({company:'amazon'}),headers:expect.objectContaining({authorization:'Bearer test'})}))
})

it('limits every signed-in preview to five distinct problems and keeps the rest private',async()=>{
 const {default:packs}=await import('./catalogs.json')
 vi.stubGlobal('catalogs',packs)
 for(const slug of Object.keys(packs)){
  const url='https://placementsheet.pages.dev/api/preview/'+slug+'?limit=999'
  expect((await worker.fetch(new Request(url))).status).toBe(401)
  vi.stubGlobal('fetch',vi.fn().mockResolvedValueOnce(Response.json({id:'a'})).mockResolvedValueOnce(Response.json({id:'a',email_confirmed_at:true})))
  const signed=()=>worker.fetch(new Request(url,{headers:request.headers}))
  expect((await signed()).status).toBe(401)
  const res=await signed()
  expect(res.headers.get('cache-control')).toContain('no-store')
  const data=await res.json()
  expect(Object.keys(data)).toEqual(['rows'])
  expect(data.rows).toHaveLength(5)
  expect(new Set(data.rows.map(row=>row.slug)).size).toBe(5)
  expect((await authorize(new Request(request.url),slug)).status).toBe(401)
 }
})
it('sets the company canonical and indexes only public pages',async()=>{
 const env={ASSETS:{fetch:()=>new Response('<div id="root"></div><title>Default</title><link rel="canonical" href="/"/>',{headers:{'content-type':'text/html'}})}}
 vi.stubGlobal('catalogs',{amazon:{rows:[]}})
 const load=p=>worker.fetch(new Request('https://placementsheet.pages.dev'+p),env)
 const html=await (await load('/companies/amazon')).text()
 expect(html).not.toContain('<ul>')
 expect(html).toContain('href="https://placementsheet.pages.dev/companies/amazon"')
 expect((await load('/admin')).headers.get('X-Robots-Tag')).toBe('noindex')
 expect((await (await load('/sitemap.xml')).text()).match(/<loc>/g)).toHaveLength(13)
})

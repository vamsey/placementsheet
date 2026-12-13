import {it, expect, vi, afterEach} from 'vitest'
import worker,{authorize} from './worker.js'
const request = new Request('https://placementsheet.pages.dev/api/companies/tcs',{headers:{authorization:'Bearer test'}})
afterEach(()=>vi.unstubAllGlobals())
it('refuses old claim and unauthenticated requests',async()=>{
 expect((await worker.fetch(new Request('https://placementsheet.pages.dev/api/premium/claim',{method:'POST'}))).status).toBe(405)
 expect((await authorize(new Request(request.url),['private'])).status).toBe(401)
})
it.each([[false,true,401],[true,false,403],[true,true,200]])('checks verified user %s and current grant %s',async(confirmed,active,status)=>{
 vi.stubGlobal('fetch',vi.fn().mockResolvedValueOnce(Response.json({id:'a',email_confirmed_at:confirmed})).mockResolvedValueOnce(Response.json(active?[{user_id:'a'}]:[])))
 const response = await authorize(request,['private'])
 expect(response.status).toBe(status)
 expect(await response.json()).toEqual(status===200?{ids:['private']}:{})
})

it('uses current assignments for an authorized catalog',async()=>{
 vi.stubGlobal('fetch',vi.fn().mockResolvedValueOnce(Response.json({id:'a',email_confirmed_at:true})).mockResolvedValueOnce(Response.json([{user_id:'a'}])).mockResolvedValueOnce(Response.json(['new-question'])))
 const response=await authorize(request,['old-question'],'amazon')
 expect(await response.json()).toEqual({ids:['new-question']})
})

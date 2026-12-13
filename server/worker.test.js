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

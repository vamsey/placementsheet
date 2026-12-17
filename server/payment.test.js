import {webcrypto} from 'node:crypto'
import {it,expect,vi,afterEach} from 'vitest'
import {createHmac} from 'node:crypto'
import worker,{authorize} from './worker.js'
const env={RAZORPAY_MODE:'live',RAZORPAY_KEY_ID:'rzp_live_mock',RAZORPAY_KEY_SECRET:'mock',
 RAZORPAY_WEBHOOK_SECRET:'webhook',SUPABASE_SERVICE_ROLE_KEY:'sb_secret_fake'}
const sign=(key,data)=>createHmac('sha256',key).update(data).digest('hex')
const body=JSON.stringify({event:'payment.captured',payload:{payment:{entity:{id:'pay_1',order_id:'order_1'}}}})
const send=(sig,config=env)=>worker.fetch(new Request('https://example.org/api/payments/webhook',{
 method:'POST',headers:{'x-razorpay-signature':sig},body}),config)
afterEach(()=>vi.unstubAllGlobals())
it('rejects forged events',async()=>{
 expect((await send('0'.repeat(64))).status).toBe(403)
})
it.each([[900,'captured','live',200,3,'v2',900],[4900,'captured','live',403,1,'v2',4900],[4900,'captured','live',200,3],[4900,'captured','test',200,3],[49,'captured','live',409,2],[4900,'authorized','live',503,2]])('checks %s %s %s',async(amount,status,mode,code,calls,version='v1',orderAmount=4900)=>{
 vi.stubGlobal('crypto',webcrypto)
 const api=vi.fn().mockResolvedValueOnce(Response.json({id:'order_1',notes:{uid:'u',plan:'placementsheet_month_'+version},amount:orderAmount,currency:'INR'}))
 .mockResolvedValueOnce(Response.json({id:'pay_1',order_id:'order_1',amount,status,currency:'INR',amount_refunded:0}))
 .mockResolvedValueOnce(Response.json(null))
 vi.stubGlobal('fetch',api)
 expect((await send(sign('webhook',body),{...env,RAZORPAY_MODE:mode,RAZORPAY_KEY_ID:'rzp_'+mode+'_mock'})).status).toBe(code)
 expect(api).toHaveBeenCalledTimes(calls)
 if(calls===3)expect(JSON.parse(api.mock.calls[2][1].body).sandbox).toBe(mode==='test')
 if(calls===3)expect(api.mock.calls[2][0]).toContain('/rpc/ps_record_payment')
})


it.each(['test','live'])('isolates sandbox catalogs in %s mode',async mode=>{
 const api=vi.fn().mockResolvedValueOnce(Response.json({id:'u',email_confirmed_at:true}))
 .mockResolvedValueOnce(Response.json({},{status:403})).mockResolvedValueOnce(Response.json(['q']))
 vi.stubGlobal('fetch',api)
 const res=await authorize(new Request('https://example.org',{headers:{authorization:'Bearer mock'}}),'tcs',{...env,RAZORPAY_MODE:mode})
 expect(res.status).toBe(mode==='test'?200:403)
 expect(api).toHaveBeenCalledTimes(mode==='test'?3:2)
 if(mode==='test')expect(api.mock.calls[2][1].headers.authorization).toBeUndefined()
})

it.each([['monthly',900,'placementsheet_month_v2'],['lifetime',9900,'placementsheet_lifetime_v1']])('prices %s on the server',async(plan,amount,version)=>{
 vi.stubGlobal('crypto',webcrypto)
 const api=vi.fn().mockResolvedValueOnce(Response.json({id:'u',email_confirmed_at:true})).mockResolvedValueOnce(Response.json({id:'order_1'}))
 vi.stubGlobal('fetch',api)
 const res=await worker.fetch(new Request('https://example.org/api/payments/order',{method:'POST',headers:{authorization:'Bearer mock'},body:JSON.stringify({plan,amount:1})}),env)
 expect(res.status).toBe(200)
 expect(JSON.parse(api.mock.calls[1][1].body)).toMatchObject({amount,currency:'INR',notes:{plan:version,uid:'u'}})
})

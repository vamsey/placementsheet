import {webcrypto} from 'node:crypto'
import {it,expect,vi,afterEach} from 'vitest'
import {createHmac} from 'node:crypto'
import worker from './worker.js'
const env={RAZORPAY_MODE:'live',RAZORPAY_KEY_ID:'rzp_live_mock',RAZORPAY_KEY_SECRET:'mock',
 RAZORPAY_WEBHOOK_SECRET:'webhook',SUPABASE_SERVICE_ROLE_KEY:'mock'}
const sign=(key,data)=>createHmac('sha256',key).update(data).digest('hex')
const body=JSON.stringify({event:'payment.captured',payload:{payment:{entity:{id:'pay_1',order_id:'order_1'}}}})
const send=(sig,config=env)=>worker.fetch(new Request('https://example.org/api/payments/webhook',{
 method:'POST',headers:{'x-razorpay-signature':sig},body}),config)
afterEach(()=>vi.unstubAllGlobals())
it('rejects forged events',async()=>{
 expect((await send('0'.repeat(64))).status).toBe(403)
})
it.each([[4900,'captured','live',200,3],[4900,'captured','test',200,2],[49,'captured','live',409,2],[4900,'authorized','live',503,2]])('checks %s %s %s',async(amount,status,mode,code,calls)=>{
 vi.stubGlobal('crypto',webcrypto)
 const api=vi.fn().mockResolvedValueOnce(Response.json({id:'order_1',notes:{uid:'u',plan:'placementsheet_month_v1'},amount:4900,currency:'INR'}))
 .mockResolvedValueOnce(Response.json({id:'pay_1',order_id:'order_1',amount,status,currency:'INR',amount_refunded:0}))
 .mockResolvedValueOnce(Response.json(null))
 vi.stubGlobal('fetch',api)
 expect((await send(sign('webhook',body),{...env,RAZORPAY_MODE:mode,RAZORPAY_KEY_ID:'rzp_'+mode+'_mock'})).status).toBe(code)
 expect(api).toHaveBeenCalledTimes(calls)
 if(calls===3)expect(api.mock.calls[2][0]).toContain('/rpc/ps_record_payment')
})


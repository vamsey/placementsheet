const url = 'https://plrxzbqgrrsartaaryfz.supabase.co'
const key = 'sb_publishable_C5wCTx3D56r5q9vjj0ruQw_YC08mBLV'
function reply(status, data = {}) {
 return Response.json(data, {status, headers:{'Cache-Control':'private, no-store'}})
}
export async function authorize(request, slug) {
 const authorization = request.headers.get('authorization')
 if (!authorization?.startsWith('Bearer ')) return reply(401)
 const headers = {apikey:key, authorization}
 try {
  const user = await fetch(url+'/auth/v1/user',{headers})
  if (!user.ok) return reply([401,403].includes(user.status) ? 401 : 503)
  const {id,email_confirmed_at} = await user.json()
  if (!id || !email_confirmed_at) return reply(401)
  // Supabase checks the verified owner or a current Premium grant.
  const pack = await fetch(url+'/rest/v1/rpc/ps_pack',{method:'POST',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify({company:slug})})
  if(!pack.ok)return reply([401,403].includes(pack.status)?pack.status:503)
  const published=await pack.json()
  return Array.isArray(published)?reply(200,{ids:published}):reply(503)
 } catch { return reply(503) }
}
export default {
 async fetch(request, env) {
  const path = new URL(request.url).pathname
  if (!path.startsWith('/api/')) return env.ASSETS.fetch(request)
  const action = /^[/]api[/]payments[/](config|order|verify|webhook)$/.exec(path)?.[1]
  if (action) return request.method === (action==='config'?'GET':'POST') ? checkout(request,env,action) : reply(405)
  if (request.method !== 'GET') return reply(405)
  if (path === '/api/auth/config') return reply(200,{url,key})
  const slug = /^\/api\/companies\/([a-z0-9-]+)$/.exec(path)?.[1]
  if (!slug || !Object.hasOwn(catalogs,slug)) return reply(404)
  return authorize(request,slug)
 }
}

async function signed(secret,message,sig) {
 if (!/^[a-f0-9]{64}$/.test(sig||'')) return false
 const enc=new TextEncoder()
 const k=await crypto.subtle.importKey('raw',enc.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['verify'])
 return crypto.subtle.verify('HMAC',k,Uint8Array.from(sig.match(/../g),h=>parseInt(h,16)),enc.encode(message))
}

async function checkout(request,env,action) {
 const {RAZORPAY_MODE:mode,RAZORPAY_KEY_ID:id,RAZORPAY_KEY_SECRET:secret,
  RAZORPAY_WEBHOOK_SECRET:hook,SUPABASE_SERVICE_ROLE_KEY:service}=env
 const live=mode==='live'
 if (!['test','live'].includes(mode)||!id?.startsWith('rzp_'+mode+'_')||!secret||!hook||(live&&!service)) return reply(503)
 const rpc=(name,headers,body={})=>fetch(url+'/rest/v1/rpc/'+name,{
  method:'POST',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify(body)})
 async function provider(path,body) {
  const res=await fetch('https://api.razorpay.com/v1/'+path,{
   method:body?'POST':'GET',headers:{Authorization:'Basic '+btoa(id+':'+secret),'Content-Type':'application/json'},
   body:JSON.stringify(body)})
  if (!res.ok) throw Error()
  return res.json()
 }
 try {
  let uid,oid,pid
  if (action==='webhook') {
   const raw=await request.text()
   if (!await signed(hook,raw,request.headers.get('x-razorpay-signature'))) return reply(403)
   const event=JSON.parse(raw)
   if (event.event!=='payment.captured') return reply(200)
   const payment=event.payload.payment.entity
   oid=payment.order_id
   pid=payment.id
   if (!oid) return reply(200)
  } else {
   const authorization=request.headers.get('authorization')
   if (!authorization?.startsWith('Bearer ')) return reply(401)
   const headers={apikey:key,authorization}
   const auth=await fetch(url+'/auth/v1/user',{headers})
   if (!auth.ok) return reply(401)
   const user=await auth.json()
   if (!user.email_confirmed_at||!user.id) return reply(401)
   uid=user.id
   if (!live) {
    const owner=await rpc('ps_is_owner',headers)
    if (!owner.ok||await owner.json()!==true) return reply(403)
   }
   if (action==='config') return reply(200,{mode})
   if (action==='order') {
    const order=await provider('orders',{amount:4900,currency:'INR',receipt:crypto.randomUUID(),
     notes:{plan:'placementsheet_month_v1',uid}})
    return reply(200,{key:id,order:order.id,mode})
   }
   const body=await request.json()
   oid=body.razorpay_order_id
   pid=body.razorpay_payment_id
   if (!await signed(secret,oid+'|'+pid,body.razorpay_signature)) return reply(403)
  }
  if (!/^order_[a-zA-Z0-9]+$/.test(oid)||!/^pay_[a-zA-Z0-9]+$/.test(pid)) return reply(400)
  const order=await provider('orders/'+oid)
  if (order.notes?.plan!=='placementsheet_month_v1') return reply(uid?403:200)
  if (order.id!==oid||!order.notes.uid||(uid&&uid!==order.notes.uid)||
      order.amount!==4900||order.currency!=='INR') return reply(403)
  const payment=await provider('payments/'+pid)
  if (payment.id!==pid||payment.order_id!==oid||payment.amount!==4900||
      payment.currency!=='INR'||payment.amount_refunded!==0) return reply(409)
  if (payment.status!=='captured') return reply(503)
  if (live) {
   const grant=await rpc('ps_record_payment',{apikey:service,authorization:'Bearer '+service},
    {uid:order.notes.uid,oid,pid})
   if (!grant.ok) return reply(503)
  }
  return reply(200,{mode})
 } catch { return reply(503) }
}

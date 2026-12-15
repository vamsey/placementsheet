const url = 'https://plrxzbqgrrsartaaryfz.supabase.co'
const key = 'sb_publishable_C5wCTx3D56r5q9vjj0ruQw_YC08mBLV'
function serviceHeaders(service) {
 return service.startsWith('sb_secret_') ? {apikey:service} : {apikey:service,authorization:'Bearer '+service}
}
function reply(status, data = {}) {
 return Response.json(data, {status, headers:{'Cache-Control':'private, no-store'}})
}
export async function authorize(request, slug, env={}) {
 const authorization = request.headers.get('authorization')
 if (!authorization?.startsWith('Bearer ')) return reply(401)
 const headers = {apikey:key, authorization}
 try {
  const user = await fetch(url+'/auth/v1/user',{headers})
  if (!user.ok) return reply([401,403].includes(user.status) ? 401 : 503)
  const {id,email_confirmed_at} = await user.json()
  if (!id || !email_confirmed_at) return reply(401)
  // Supabase checks the verified owner or a current Premium grant.
  let pack = await fetch(url+'/rest/v1/rpc/ps_pack',{method:'POST',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify({company:slug})})
  if(pack.status===403 && env.RAZORPAY_MODE==='test' && env.SUPABASE_SERVICE_ROLE_KEY){
   const service=env.SUPABASE_SERVICE_ROLE_KEY
   pack=await fetch(url+'/rest/v1/rpc/ps_test_pack',{method:'POST',
    headers:{...serviceHeaders(service),'Content-Type':'application/json'},
    body:JSON.stringify({uid:id,company:slug})})
  }
  if(!pack.ok)return reply([401,403].includes(pack.status)?pack.status:503)
  const published=await pack.json()
  if(!Array.isArray(published))return reply(503)
  const packData=typeof catalogs==='undefined'?undefined:catalogs[slug]
  if(!packData?.rows)return reply(200,{ids:published})
  // Respect removals from the original Supabase catalog and keep admin additions.
  const original=new Set(packData.base)
  const allowed=new Set(published)
  const rows=packData.rows.filter(row=>!original.has(row.id)||allowed.has(row.id))
  return reply(200,{ids:published,rows})
 } catch { return reply(503) }
}
const origin='https://placementsheet.pages.dev'
const names={amazon:'Amazon',microsoft:'Microsoft',tcs:'TCS',infosys:'Infosys',wipro:'Wipro',accenture:'Accenture',cognizant:'Cognizant',razorpay:'Razorpay',zomato:'Zomato',flipkart:'Flipkart'}
const pages={
 '/':['PlacementSheet | Free DSA practice for placements','Study data structures and algorithms, track progress and try five free interview questions per company.'],
 '/sheet':['Free A-Z DSA practice sheet | PlacementSheet','Practice arrays, trees, graphs and dynamic programming. Track solved problems and plan your revision.'],
 '/companies':['Company-wise DSA questions | PlacementSheet','Preview five coding problems per company and explore placement preparation for Amazon, TCS, Microsoft and more.']
}
for(const [slug,name] of Object.entries(names)){
 pages['/companies/'+slug]=[name+' DSA interview questions | PlacementSheet','Try five free '+name+' coding problems. Explore topics, difficulty and frequency, and track your interview preparation.']
}
function preview(slug){
 const rows=catalogs[slug].rows
 const picked=new Set()
 for(const level of ['Easy','Medium','Hard']){
  const row=rows.find(r=>r.difficulty===level)
  if(row)picked.add(row)
 }
 for(const row of rows){
  if(picked.size>=5)break
  picked.add(row)
 }
 return [...picked]
}
async function publicPage(request,env,path){
 const plain={'content-type':'text/plain; charset=utf-8'}
 if(path==='/googlee2bfd022678e1ef6.html')return new Response('google-site-verification: googlee2bfd022678e1ef6.html',{headers:plain})
 if(path==='/robots.txt')return new Response('User-agent: *\nAllow: /\nSitemap: '+origin+'/sitemap.xml',{headers:plain})
 if(path==='/sitemap.xml')return new Response('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+Object.keys(pages).map(p=>'<url><loc>'+origin+p+'</loc></url>').join('')+'</urlset>',{headers:{'content-type':'application/xml'}})
 const response=await env.ASSETS.fetch(request)
 if(!response.headers.get('content-type')?.includes('text/html')||request.method!=='GET')return response
 const route=path.replace(/\/$/,'')||'/'
 const headers=new Headers(response.headers)
 headers.delete('etag')
 headers.delete('content-length')
 if(!Object.hasOwn(pages,route)){
  headers.set('X-Robots-Tag','noindex')
  return new Response(response.body,{status:response.status,headers})
 }
 const [title,description]=pages[route]
 const slug=route.split('/')[2]
 const sample=slug?'<ul>'+preview(slug).map(row=>'<li>'+row.title.replaceAll('&','&amp;').replaceAll('<','&lt;')+'</li>').join('')+'</ul>':''
 const html=(await response.text()).replace(/<title>.*?<\/title>/,'<title>'+title+'</title>')
  .replace(/(<meta (?:name="description"|property="og:description") content=")[^"]*/g,'$1'+description)
  .replace(/(<meta property="og:title" content=")[^"]*/,'$1'+title)
  .replace(/(<link rel="canonical" href="|<meta property="og:url" content=")[^"]*/g,'$1'+origin+route)
  .replace('<div id="root"></div>','<div id="root"><h1>'+title.split(' | ')[0]+'</h1><p>'+description+'</p>'+sample+'</div>')
 return new Response(html,{status:response.status,headers})
}
export default {
 async fetch(request, env) {
  const path = new URL(request.url).pathname
  if (!path.startsWith('/api/')) return publicPage(request,env,path)
  const sample=/^[/]api[/]preview[/]([a-z0-9-]+)$/.exec(path)?.[1]
  if(sample && request.method==='GET')return Object.hasOwn(catalogs,sample)?reply(200,{rows:preview(sample)}):reply(404)
  const action = /^[/]api[/]payments[/](config|status|order|verify|webhook)$/.exec(path)?.[1]
  if (action) return request.method === (['status','config'].includes(action)?'GET':'POST') ? checkout(request,env,action) : reply(405)
  if (request.method !== 'GET') return reply(405)
  if (path === '/api/auth/config') return reply(200,{url,key})
  const slug = /^\/api\/companies\/([a-z0-9-]+)$/.exec(path)?.[1]
  if (!slug || !Object.hasOwn(catalogs,slug)) return reply(404)
  return authorize(request,slug,env)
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
 if (!['test','live'].includes(mode)||!id?.startsWith('rzp_'+mode+'_')||!secret||!hook||!service) return reply(503)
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
   if(action==='status'){
    if(live)return reply(200,{active:false})
    const status=await rpc('ps_test_pack',{...serviceHeaders(service)},{uid,company:'tcs'})
    return reply(200,{active:status.ok})
   }
   if (!live && env.RAZORPAY_TEST_USERS!=='all') {
    const owner=await rpc('ps_is_owner',headers)
    if (!owner.ok||await owner.json()!==true) return reply(403)
   }
   if (action==='config') return reply(200,{mode})
   if (action==='order') {
    const {plan='monthly'}=await request.json()
    if(plan!=='monthly'&&plan!=='lifetime')return reply(400)
    const lifetime=plan==='lifetime'
    const order=await provider('orders',{amount:lifetime?9900:4900,currency:'INR',receipt:crypto.randomUUID(),
     notes:{plan:lifetime?'placementsheet_lifetime_v1':'placementsheet_month_v1',uid}})
    return reply(200,{key:id,order:order.id,mode})
   }
   const body=await request.json()
   oid=body.razorpay_order_id
   pid=body.razorpay_payment_id
   if (!await signed(secret,oid+'|'+pid,body.razorpay_signature)) return reply(403)
  }
  if (!/^order_[a-zA-Z0-9]+$/.test(oid)||!/^pay_[a-zA-Z0-9]+$/.test(pid)) return reply(400)
  const order=await provider('orders/'+oid)
  const lifetime=order.notes?.plan==='placementsheet_lifetime_v1'
  const amount=lifetime?9900:4900
  if (!lifetime && order.notes?.plan!=='placementsheet_month_v1') return reply(uid?403:200)
  if (order.id!==oid||!order.notes.uid||(uid&&uid!==order.notes.uid)||
      order.amount!==amount||order.currency!=='INR') return reply(403)
  const payment=await provider('payments/'+pid)
  if (payment.id!==pid||payment.order_id!==oid||payment.amount!==amount||
      payment.currency!=='INR'||payment.amount_refunded!==0) return reply(409)
  if (payment.status!=='captured') return reply(503)
  {
   const grant=await rpc('ps_record_payment',{...serviceHeaders(service)},
    {uid:order.notes.uid,oid,pid,lifetime,sandbox:!live})
   if (!grant.ok) return reply(503)
  }
  return reply(200,{mode,lifetime})
 } catch { return reply(503) }
}

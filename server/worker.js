const url = 'https://plrxzbqgrrsartaaryfz.supabase.co'
const key = 'sb_publishable_C5wCTx3D56r5q9vjj0ruQw_YC08mBLV'
function reply(status, data = {}) {
 return Response.json(data, {status, headers:{'Cache-Control':'private, no-store'}})
}
export async function authorize(request, ids, slug) {
 const authorization = request.headers.get('authorization')
 if (!authorization?.startsWith('Bearer ')) return reply(401)
 const headers = {apikey:key, authorization}
 try {
  const user = await fetch(url+'/auth/v1/user',{headers})
  if (!user.ok) return reply([401,403].includes(user.status) ? 401 : 503)
  const {id,email_confirmed_at} = await user.json()
  if (!id || !email_confirmed_at) return reply(401)
  const access = await fetch(url+'/rest/v1/premium_access?select=user_id&user_id=eq.'+encodeURIComponent(id)+'&limit=1',{headers})
  if (!access.ok) return reply(503)
  if ((await access.json())[0]?.user_id !== id) return reply(403)
  if (!slug) return reply(200,{ids})
  const pack = await fetch(url+'/rest/v1/rpc/ps_pack',{method:'POST',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify({company:slug})})
  if(!pack.ok)return reply(pack.status===403?403:503)
  const published=await pack.json()
  return Array.isArray(published)?reply(200,{ids:published}):reply(503)
 } catch { return reply(503) }
}
export default {
 async fetch(request, env) {
  const path = new URL(request.url).pathname
  if (!path.startsWith('/api/')) return env.ASSETS.fetch(request)
  if (request.method !== 'GET') return reply(405)
  if (path === '/api/auth/config') return reply(200,{url,key})
  const slug = /^\/api\/companies\/([a-z0-9-]+)$/.exec(path)?.[1]
  if (!slug || !Object.hasOwn(catalogs,slug)) return reply(404)
  return authorize(request,catalogs[slug],slug)
 }
}

import { emailClient } from '../companies/emailAuth'
import { account } from '../sheet/studyStorage'
import { loadPublicCatalog } from './questions'

async function guestVisit(){
 if(account || navigator.doNotTrack==='1'|| location.pathname.startsWith('/admin') || navigator.webdriver) return
 try {
  const key='ps-guest-v1'
  const now=Date.now()
  let {id,time}=JSON.parse(localStorage.getItem(key)||'{}')
  if(time && now-time<900000)return
  if(!id||!time||now-time>30*86400000)id=crypto.randomUUID()
  const {error}=await (await emailClient()).rpc('ps_visit',{browser_id:id})
  if(!error)localStorage.setItem(key,JSON.stringify({id,time:now}))
 }catch { /* Blocked storage or analytics must never interrupt practice. */ }
}
export async function initializeCatalog(){
 void guestVisit()
 try{
  const client=await emailClient()
  const {data,error}=await client.rpc('ps_content').abortSignal(AbortSignal.timeout(5000))
  if(error)throw error
  loadPublicCatalog(data)
 }catch{
  loadPublicCatalog({rows:[],hidden:[],counts:{}})
  console.warn('Using the built-in practice sheet while catalog updates are unavailable.')
 }
}

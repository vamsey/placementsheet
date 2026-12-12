import type { User } from '@supabase/supabase-js'
export let currentStudent:User|null = null
import { useSyncExternalStore } from 'react'
import { emailClient } from '../companies/emailAuth'

export let account = ''
const valid = /^placementsheet-(attempt|completed|bookmark):.+$/
let status = 'Saved on this browser'
const listeners = new Set<()=>void>()
function update(value:string) {
 status = value
 listeners.forEach(fn=>fn())
}
function subscribe(fn:()=>void) {
 listeners.add(fn)
 return ()=>{listeners.delete(fn)}
}
export function useSyncStatus() { return useSyncExternalStore(subscribe,()=>status) }

let running = false
let repeat = false
const prefix = ()=>account ? 'study:'+account+':' : ''
const pending = ()=> 'pending:'+account+':'
export const studyStorage = {
 keys:()=>Object.keys(localStorage).filter(k=>k.startsWith(prefix())).map(k=>k.slice(prefix().length)),
 getItem:(key:string)=>localStorage.getItem(prefix()+key),
 setItem(key:string,value:string) {
  localStorage.setItem(prefix()+key,value)
  if (!account || !valid.test(key)) return
  localStorage.setItem(pending()+key,value)
  void sync()
 }
}

export function importGuestProgress() {
 if (!account || status!=='Synced') return
 const keys = Object.keys(localStorage).filter(k=>valid.test(k) && studyStorage.getItem(k)===null)
 for (const key of keys) studyStorage.setItem(key,localStorage.getItem(key)!)
 window.dispatchEvent(new StorageEvent('storage'))
 return keys.length
}

async function sync(pull=false) {
 if (!account) return
 if (running) { repeat=true; return }
 running=true
 update('Syncing…')
 try {
  const client = await emailClient()
  if (!client) throw Error()
  const table = ()=>client.from('study_entries')
  if (pull) {
   for (let offset=0;;offset+=500) {
    const {data,error} = await table().select('entry_key,value').eq('user_id',account).order('entry_key').range(offset,offset+499)
    if (error) throw error
    for (const {entry_key:key,value} of data) {
     if (valid.test(key) && localStorage.getItem(pending()+key)===null) localStorage.setItem(prefix()+key,value)
    }
    if (data.length<500) break
   }
   window.dispatchEvent(new StorageEvent('storage'))
  }
  const rows = Object.keys(localStorage).filter(key=>key.startsWith(pending())).map(key=>({
   user_id:account, entry_key:key.slice(pending().length), value:localStorage.getItem(key)
  })).filter(row=>row.value!==null)
  if (rows.length) {
   const {error} = await table().upsert(rows)
   if (error) throw error
   for (const row of rows) {
    const key = pending()+row.entry_key
    if (localStorage.getItem(key)===row.value) localStorage.removeItem(key)
   }
  }
  update('Synced')
 } catch { update('Sync pending · reconnect to retry') }
 finally {
  running=false
  if (repeat) { repeat=false; void sync(true) }
 }
}

export async function initializeStudy() {
 try {
  const client = await emailClient()
  if (!client) return
  currentStudent = (await client.auth.getSession()).data.session?.user ?? null
  account = currentStudent?.id ?? ''
  client.auth.onAuthStateChange((event,session)=>{
   if ((session?.user.id ?? '')===account) return
   if(event==='SIGNED_OUT') { location.replace('/sheet'); return }
   if(event!=='SIGNED_IN'||location.pathname!=='/signin') location.reload()
  })
  if (!account) return
  window.addEventListener('online',()=>void sync(true))
  window.addEventListener('focus',()=>void sync(true))
  window.addEventListener('storage',event=>{
   if (event.key?.startsWith(prefix())) window.dispatchEvent(new StorageEvent('storage'))
  })
  void sync(true)
 } catch { update('Offline · guest mode') }
}

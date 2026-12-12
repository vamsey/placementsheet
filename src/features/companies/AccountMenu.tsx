import { useEffect, useId, useRef, useState } from 'react'
import { BookOpen, Building2, CircleCheck, Crown, LayoutDashboard, LogOut } from 'lucide-react'
import { currentStudent, useSyncStatus } from '../sheet/studyStorage'
import { emailClient, signOut } from './emailAuth'
import './account.css'

export function studentName(user: {user_metadata: Record<string,unknown>;email?:string}) {
 const {name,full_name,given_name}=user.user_metadata
 return [name,full_name,given_name,user.email?.split('@')[0],'Student']
  .find((v): v is string=>typeof v==='string' && !!v.trim())!.trim()
}

export default function AccountMenu({login='/signin'}:{login?:string}) {
 const user=currentStudent
 const status=useSyncStatus()
 const [open,setOpen]=useState(false)
 const [busy,setBusy]=useState(false)
 const [error,setError]=useState('')
 const [plan,setPlan]=useState('')
 const box=useRef<HTMLDivElement>(null)
 const trigger=useRef<HTMLButtonElement>(null)
 const panel=useId()
 useEffect(()=>{
  if (!open || !user) return
  let active=true
  const close=(e:Event)=>{if (!box.current?.contains(e.target as Node)) setOpen(false)}
  const escape=(e:KeyboardEvent)=>{
   if(e.key==='Escape'){setOpen(false);trigger.current?.focus()}
  }
  document.addEventListener('pointerdown',close)
  document.addEventListener('focusin',close)
  document.addEventListener('keydown',escape)
  void emailClient().then(async client=>{
   const {data,error}=await client.from('premium_access').select('expires_at').eq('user_id',user.id).maybeSingle()
   if(active)setPlan(error?'':data?'Premium until '+new Date(data.expires_at).toLocaleDateString('en-IN'):'Free plan')
  }).catch(()=>{if(active)setPlan('')})
  return ()=>{
   active=false
   document.removeEventListener('pointerdown',close)
   document.removeEventListener('focusin',close)
   document.removeEventListener('keydown',escape)
  }
 },[open,user])
 if (!user) return <div className="ps-account"><a href={login} className="ps-login">Sign in</a></div>
 const name=studentName(user)
 const initial=Array.from(name)[0].toLocaleUpperCase()
 async function logout(){
  setBusy(true)
  try {await signOut()} catch {setError('Sign out failed. Please try again.');setBusy(false)}
 }
 return <div className="ps-account" ref={box}>
  <button className="ps-avatar" type="button" ref={trigger} onClick={()=>setOpen(v=>!v)}
   aria-label={'Account for '+name} aria-expanded={open} aria-controls={open?panel:undefined} title={'Signed in as '+name}>{initial}</button>
  {open&&<div className="ps-profile" id={panel} role="group" aria-label="Your account">
   <div className="ps-identity">
    <strong>{name}</strong><span>{user.email}</span>
    <small><CircleCheck size={14}/> Signed in{plan&&' · '+plan}</small>
    <span>{status}</span>
   </div>
   <a href="/dashboard"><LayoutDashboard size={16}/>Dashboard & revision</a>
   <a href="/sheet"><BookOpen size={16}/>DSA sheet</a>
   <a href="/companies"><Building2 size={16}/>Company catalogs</a>
   {plan==='Free plan'&&<a href="/checkout"><Crown size={16}/>Explore Premium</a>}
   <button type="button" disabled={busy} onClick={()=>void logout()}><LogOut size={16}/>{busy?'Signing out…':'Sign out'}</button>
   {error&&<p role="alert">{error}</p>}
  </div>}
 </div>
}

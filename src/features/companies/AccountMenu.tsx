import {accountFetch} from './emailAuth'
import { useEffect, useId, useRef, useState } from 'react'
import { Gift, BookOpen, Building2, CircleCheck, Crown, LayoutDashboard, LogOut } from 'lucide-react'
import { currentStudent, useSyncStatus } from '../sheet/studyStorage'
import { emailClient, signOut } from './emailAuth'
import './account.css'

export function studentName(user: {user_metadata: Record<string,unknown>;email?:string}) {
 const {name,full_name,given_name}=user.user_metadata
 return [name,full_name,given_name,user.email?.split('@')[0],'Student']
  .find((v): v is string=>typeof v==='string' && !!v.trim())!.trim()
}

let pending:Promise<boolean>|undefined
export function useOwner(){
 const [owner,setOwner]=useState(false)
 useEffect(()=>{
  if(!currentStudent)return
  let active=true
  // Share only in-flight reads. The database enforces all actual permissions.
  pending??=emailClient().then(async client=>{
   const {data,error}=await client.rpc('ps_is_owner')
   return !error && data===true
  }).catch(()=>false).finally(()=>{pending=undefined})
  void pending.then(value=>{if(active)setOwner(value)})
  return ()=>{active=false}
 },[])
 return owner
}

export default function AccountMenu({login='/signin'}:{login?:string}) {
 const user=currentStudent
 const owner=useOwner()
 const status=useSyncStatus()
 const [open,setOpen]=useState(false)
 const [busy,setBusy]=useState(false)
 const [error,setError]=useState('')
 const [invite,setInvite]=useState("")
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
  if(!owner)void emailClient().then(async client=>{
   const {data,error}=await client.from('premium_access').select('expires_at').eq('user_id',user.id).maybeSingle()
   if(active && !data && !error){
    const res=await accountFetch('/api/payments/status')
    if(res.ok && (await res.json()).active){
     if(active)setPlan('Premium · Test mode')
     return
    }
   }
   if(active)setPlan(error?'':data?.expires_at==='infinity'?'Lifetime Premium':data&&Date.parse(data.expires_at)>Date.now()?'Premium until '+new Date(data.expires_at).toLocaleDateString('en-IN'):'Free plan')
  }).catch(()=>{if(active)setPlan('')})
  return ()=>{
   active=false
   document.removeEventListener('pointerdown',close)
   document.removeEventListener('focusin',close)
   document.removeEventListener('keydown',escape)
  }
 },[open,user,owner])
 if (!user) return <div className="ps-account"><a href={login} className="ps-login">Sign in</a></div>
 const name=studentName(user)
 const initial=Array.from(name)[0].toLocaleUpperCase()
 async function logout(){
  setBusy(true)
  try {await signOut()} catch {setError('Sign out failed. Please try again.');setBusy(false)}
 }
 return <div className="ps-account" ref={box}>
  {owner&&<a className="ps-admin-link" href="/admin">Admin</a>}
  <button className="ps-avatar" type="button" ref={trigger} onClick={()=>setOpen(v=>!v)}
   aria-label={'Account for '+name} aria-expanded={open} aria-controls={open?panel:undefined} title={'Signed in as '+name}>{initial}</button>
  {open&&<div className="ps-profile" id={panel} role="group" aria-label="Your account">
   <div className="ps-identity">
    <b className="profile-monogram" aria-hidden="true">{initial}</b><strong>{name}</strong><span>{user.email}</span>
    <small><CircleCheck size={14}/> Signed in{owner?' · Admin · Lifetime Premium':plan&&' · '+plan}</small>
    </div><div className="profile-sync"><CircleCheck size={14}/>{status}
   </div>
   <a href="/dashboard"><LayoutDashboard size={16}/>Dashboard & revision</a>
   <a href="/sheet"><BookOpen size={16}/>DSA sheet</a>
   <a href="/companies"><Building2 size={16}/>Company catalogs</a>
   {!owner&&plan==='Free plan'&&<a href="/checkout"><Crown size={16}/>Explore Premium</a>}
   {!owner&&plan&& !plan.includes('Lifetime')&&<>
    <button className="invite-action" type="button" onClick={async()=>{
     try{
      const {data,error}=await (await emailClient()).rpc('ps_invite')
      if(error||!data)throw Error()
      const link=location.origin+'/?ref='+data
      try{await navigator.clipboard.writeText(link);setInvite('Invite link copied')}catch{setInvite(link)}
     }catch{setInvite('Could not create a link. Try again.')}
    }}><Gift size={17}/><span>Invite a friend<strong>Earn 7 Premium days on their first purchase</strong></span></button>
    {invite&&<p role="status" className="invite-message">{invite}</p>}
   </>}
   <button type="button" disabled={busy} onClick={()=>void logout()}><LogOut size={16}/>{busy?'Signing out…':'Sign out'}</button>
   {error&&<p role="alert">{error}</p>}
  </div>}
 </div>
}

import { useEffect, useState, type FormEvent } from 'react'
import { emailClient, authUrl, publishableKey } from './emailAuth'

import {Eye, EyeOff, Mail, UserRound, LockKeyhole} from 'lucide-react'
import './auth.css'

export function PasswordField({fresh=false,label='Password'}:{fresh?:boolean;label?:string}){
 const [visible,toggle]=useState(false)
 return <div className="pass-field">
  <label htmlFor="ps-password">{label}</label>
  <div className="entry"><LockKeyhole size={17}/>
   <input id="ps-password" placeholder={fresh?'At least 8 characters':'Enter your password'} type={visible?'text':'password'} name="password" autoComplete={fresh?'new-password':'current-password'} minLength={fresh?8:undefined} required/>
   <button className="reveal" type="button" aria-label={visible?'Hide password':'Show password'} onClick={()=>toggle(!visible)}>{visible?<EyeOff size={18}/>:<Eye size={18}/>}</button>
  </div>
 </div>
}
export default function EmailForm({ path, onSuccess, company }: {company?:string;path:string; onSuccess:()=>void}) {
 const [mode, setMode] = useState<'signin'|'signup'|'forgot'|'verify'>('signin')
 const [address,setAddress]=useState('')
 const [message,setMessage] = useState('')
 const [busy,setBusy] = useState(false)
 const [pending,setPending] = useState('')
 const [seconds,setSeconds] = useState(0)
 const [google,setGoogle] = useState<boolean|null>(null)
 useEffect(()=>{
  let active=true
  void (async()=>{
   const response=await fetch(authUrl+'/auth/v1/settings',{headers:{apikey:publishableKey}})
   if(response.ok){
    const settings=await response.json()
    if(active)setGoogle(settings.external?.google===true)
   }
  })().catch(()=>{}).finally(()=>{if(active)setGoogle(value=>value??false)})
  return ()=>{active=false}
 },[])
 useEffect(()=>{
  if(!seconds)return
  const timer=setTimeout(()=>setSeconds(n=>Math.max(0,n-1)),1000)
  return ()=>clearTimeout(timer)
 },[seconds])
 async function action(kind:'google'|'resend'){
  setMessage('')
  setBusy(true)
  try {
   const {auth}=await emailClient()
   if(kind==='google'){
    const {error}=await auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin+path}})
    if(error)throw error
   } else {
    const {error}=await auth.resend({type:'signup',email:pending,options:{emailRedirectTo:location.origin+path}})
    if(error)throw error
    setSeconds(60)
    setMessage('Check your email for the latest code.')
   }
  } catch {setMessage(kind==='google'?'Google sign-in is unavailable. Try again or use email.':'Could not resend. Wait a minute and try again.')}
  finally {setBusy(false)}
 }
 async function submit(event:FormEvent<HTMLFormElement>) {
  event.preventDefault()
  const data = new FormData(event.currentTarget)
  const email = String(data.get('email')).trim()
  const password = String(data.get('password') ?? '')
  setBusy(true)
  setMessage('')
  try {
   const client = await emailClient()
   if (!client) throw Error('Email sign-in is unavailable.')
   if(mode==='verify'){
    const token=String(data.get('code')??'').trim()
    if(!/^[0-9]{6,10}$/.test(token))throw Error('Enter the numeric code in your email.')
    const result=await client.auth.verifyOtp({email:pending,token,type:'email'})
    if(result.error || !result.data.session)throw Error('Invalid or expired code. Try the latest code or request another.')
    onSuccess()
   } else if (mode === 'forgot') {
    const {error} = await client.auth.resetPasswordForEmail(email,{redirectTo:location.origin+'/account/reset'})
    if (error) throw error
    setMessage('If your account exists, check your inbox for a password reset link.')
   } else if (mode === 'signup') {
    const name = String(data.get('name')).trim()
    if (!name) throw Error('Enter your name.')
    const result = await client.auth.signUp({email,password,options:{data:{name},emailRedirectTo:location.origin+path}})
    if (result.error) throw result.error
    if (result.data.session) onSuccess()
    else {
     setPending(email)
     setMode('verify')
     setSeconds(60)
     setMessage('Check your email for a verification code. Already registered? Sign in below.')
    }
   } else {
    const {error} = await client.auth.signInWithPassword({email,password})
    if (error?.code==='email_not_confirmed') {
     setPending(email)
     setMode('verify')
     setSeconds(0)
     setMessage('Request a new verification code to finish signing up.')
     return
    }
    if (error) throw error
    onSuccess()
   }
  } catch (error) { setMessage(error instanceof Error ? error.message : 'Please try again.') }
  finally { setBusy(false) }
 }
 function switchMode(next:typeof mode) { setMode(next); setMessage('') }
 const admin=path==='/admin'
 const Heading=admin?'h2':'h1'
 const titles={signin:'Welcome back',signup:'Create your account',forgot:'Reset your password',verify:'Check your email'}
 const notes={signin:company?'Sign in to continue with '+company+'.':'Sign in to sync your practice and revision.',signup:'Save your progress across devices for free.',forgot:'Enter your email to get a password reset link.',verify:'Enter the code sent to '+pending+'.'}
 return <div className="email-access ps-auth">
  {(!admin||mode!=='signin')&&<Heading>{titles[mode]}</Heading>}
  {(!admin||mode!=='signin')&&<p className="auth-note">{notes[mode]}</p>}
  {google===null&&(mode==='signin'||mode==='signup')&&<div className="google-loading" aria-hidden="true"/>}
  {google&&(mode==='signin'||mode==='signup')&&<>
   <button className="google-oauth" type="button" disabled={busy} onClick={()=>void action('google')}>
    <span><img src={new URL('./google-signin.svg',import.meta.url).href} width="180" height="40" alt="Sign in with Google"/></span>
   </button>
   <div className="split-label">or continue with email</div>
  </>}
  <form key={mode} onSubmit={submit}>
   {mode==='verify'?<label>Verification code<input name="code" type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6,10}" maxLength={10} autoFocus required/></label>:<>
    {mode==='signup'&&<label>Name<span className="entry"><UserRound size={17}/><input name="name" placeholder="Your name" autoComplete="name" maxLength={100} required/></span></label>}
    <label>Email<span className="entry"><Mail size={17}/><input name="email" type="email" value={address} onChange={e=>setAddress(e.target.value)} autoComplete="email" autoCapitalize="none" placeholder="you@example.com" required/></span></label>
    {mode!=='forgot'&&<div className="password-row">
     <PasswordField fresh={mode==='signup'}/>
     {mode==='signin'&&<button className="forgot" type="button" disabled={busy} onClick={()=>switchMode('forgot')}>Forgot password?</button>}
    </div>}
   </>}
   {message&&<p role="status">{message}</p>}
   <button className="company-claim" disabled={busy}>{busy?'Please wait…':{signin:'Sign in',signup:'Create account',forgot:'Send reset link',verify:'Verify and continue'}[mode]}</button>
   {mode==='verify'&&<>
    <button type="button" disabled={busy||seconds>0} onClick={()=>void action('resend')}>{seconds?'Resend code in '+seconds+'s':'Resend code'}</button>
    <button type="button" disabled={busy} onClick={()=>{setAddress('');switchMode('signup')}}>Use a different email</button>
   </>}
  </form>
  {(!admin||mode!=='signin')&&<div className="switch-account">
   {mode==='signin'?'New to PlacementSheet? ':mode==='signup'?'Already registered? ':''}
   <button type="button" disabled={busy} onClick={()=>switchMode(mode==='signin'?'signup':'signin')}>{mode==='signin'?'Create an account':'Back to sign in'}</button>
  </div>}
 </div>
}

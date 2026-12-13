import { useEffect, useState, type FormEvent } from 'react'
import { emailClient, authUrl, publishableKey } from './emailAuth'

export default function EmailForm({ path, onSuccess }: {path:string; onSuccess:()=>void}) {
 const [mode, setMode] = useState<'signin'|'signup'|'forgot'|'verify'>('signin')
 const [message,setMessage] = useState('')
 const [busy,setBusy] = useState(false)
 const [pending,setPending] = useState('')
 const [seconds,setSeconds] = useState(0)
 const [google,setGoogle] = useState(false)
 useEffect(()=>{
  let active=true
  void (async()=>{
   const response=await fetch(authUrl+'/auth/v1/settings',{headers:{apikey:publishableKey}})
   if(response.ok){
    const settings=await response.json()
    if(active)setGoogle(settings.external?.google===true)
   }
  })().catch(()=>{})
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
     setMessage('Check your email for a verification code. If you already have an account, sign in instead.')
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
 if(mode==='verify')return <div className="email-access">
  <form key="verify" onSubmit={submit}>
   <h3>Verify your email</h3>
   <p style={{overflowWrap:'anywhere'}}>{pending}</p>
   <label>Verification code<input name="code" type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6,10}" maxLength={10} style={{letterSpacing:5,fontSize:22,textAlign:'center'}} autoFocus required/></label>
   {message&&<p role="status">{message}</p>}
   <button className="company-claim" disabled={busy}>Verify and continue</button>
   <button type="button" disabled={busy||seconds>0} onClick={()=>void action('resend')}>{seconds?'Resend code in '+seconds+'s':'Resend code'}</button>
   <button type="button" disabled={busy} onClick={()=>switchMode('signup')}>Use a different email</button>
   <button type="button" disabled={busy} onClick={()=>switchMode('signin')}>Back to sign in</button>
  </form></div>
 return <div className="email-access">
  {google&&mode!=='forgot'&&<button type="button" style={{width:'100%',padding:13,border:'1px solid var(--rule)',borderRadius:12,fontWeight:600,color:'var(--ink)',background:'var(--surface)'}} disabled={busy} onClick={()=>void action('google')}>Continue with Google</button>}
  <form key={mode} onSubmit={submit}>
   <h3>{mode === 'signup' ? 'Create your account' : mode === 'forgot' ? 'Reset your password' : 'Sign in with email'}</h3>
   {mode === 'signup' && <label>Name<input name="name" autoComplete="name" maxLength={100} required /></label>}
   <label>Email<input name="email" type="email" autoComplete="email" required /></label>
   {mode !== 'forgot' && <label>Password<input name="password" type="password" minLength={mode === 'signup' ? 8 : undefined} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} required /></label>}
   <button className="company-claim" disabled={busy}>{mode === 'signup' ? 'Create account' : mode === 'forgot' ? 'Send reset link' : 'Sign in'}</button>
   {mode === 'signin' && <button type="button" disabled={busy} onClick={()=>switchMode('forgot')}>Forgot password?</button>}
   {(path!=='/admin'||mode!=='signin')&&<button type="button" disabled={busy} onClick={()=>switchMode(mode === 'signin' ? 'signup' : 'signin')}>{mode === 'signin' ? 'Create an account' : 'Back to sign in'}</button>}
   {message && <p role="status">{message}</p>}
  </form></div>
}

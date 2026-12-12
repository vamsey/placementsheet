import { useState, type FormEvent } from 'react'
import { emailClient } from './emailAuth'

export default function EmailForm({ path, onSuccess }: {path:string; onSuccess:()=>void}) {
 const [mode, setMode] = useState<'signin'|'signup'|'forgot'>('signin')
 const [message,setMessage] = useState('')
 const [busy,setBusy] = useState(false)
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
   if (mode === 'forgot') {
    const {error} = await client.auth.resetPasswordForEmail(email,{redirectTo:location.origin+'/account/reset'})
    if (error) throw error
    setMessage('If your account exists, check your inbox for a password reset link.')
   } else if (mode === 'signup') {
    const name = String(data.get('name')).trim()
    if (!name) throw Error('Enter your name.')
    const result = await client.auth.signUp({email,password,options:{data:{name},emailRedirectTo:location.origin+path}})
    if (result.error) throw result.error
    if (result.data.session) onSuccess()
    else setMessage('Check your email to confirm your address and continue.')
   } else {
    const {error} = await client.auth.signInWithPassword({email,password})
    if (error) throw error
    onSuccess()
   }
  } catch (error) { setMessage(error instanceof Error ? error.message : 'Please try again.') }
  finally { setBusy(false) }
 }
 function switchMode(next:typeof mode) { setMode(next); setMessage('') }
 return <div className="email-access">
  <form key={mode} onSubmit={submit}>
   <h3>{mode === 'signup' ? 'Create your account' : mode === 'forgot' ? 'Reset your password' : 'Sign in with email'}</h3>
   {mode === 'signup' && <label>Name<input name="name" autoComplete="name" maxLength={100} required /></label>}
   <label>Email<input name="email" type="email" autoComplete="email" required /></label>
   {mode !== 'forgot' && <label>Password<input name="password" type="password" minLength={mode === 'signup' ? 8 : undefined} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} required /></label>}
   <button className="company-claim" disabled={busy}>{mode === 'signup' ? 'Create account' : mode === 'forgot' ? 'Send reset link' : 'Sign in'}</button>
   {mode === 'signin' && <button type="button" disabled={busy} onClick={()=>switchMode('forgot')}>Forgot password?</button>}
   <button type="button" disabled={busy} onClick={()=>switchMode(mode === 'signin' ? 'signup' : 'signin')}>{mode === 'signin' ? 'Create an account' : 'Back to sign in'}</button>
   {message && <p role="status">{message}</p>}
  </form></div>
}

import {PasswordField} from './EmailForm'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { emailClient } from './emailAuth'

export default function ResetPassword() {
 const [message,setMessage] = useState('')
 const [busy,setBusy]=useState(false)
 const [done,setDone] = useState(false)
 async function reset(event:FormEvent<HTMLFormElement>) {
  event.preventDefault()
  const password = String(new FormData(event.currentTarget).get('password'))
  setBusy(true)
  try {
   const client = await emailClient()
   if (!client || !(await client.auth.getSession()).data.session) throw Error('Open the reset link from your email to continue.')
   const {error} = await client.auth.updateUser({password})
   if (error) throw error
   setDone(true)
   setMessage('Your password has been updated.')
  } catch (e) {setMessage(e instanceof Error ? e.message : 'Please try again.')} finally {setBusy(false)}
 }
 return <main className="auth-reset"><section className="auth-form"><div className="email-access ps-auth"><h1>{done?"Password updated":"Choose a new password"}</h1>
 {!done && <form onSubmit={reset}><PasswordField label="New password" fresh/><button className="company-claim" disabled={busy}>{busy?"Saving…":"Save password"}</button></form>}
 {message&&<p role="status">{message}</p>}</div><footer><Link to={done?"/dashboard":"/signin"}>{done?"Go to dashboard":"Back to sign in"}</Link></footer></section></main>
}

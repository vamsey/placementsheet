import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { emailClient } from './emailAuth'

export default function ResetPassword() {
 const [message,setMessage] = useState('')
 const [done,setDone] = useState(false)
 async function reset(event:FormEvent<HTMLFormElement>) {
  event.preventDefault()
  const password = String(new FormData(event.currentTarget).get('password'))
  try {
   const client = await emailClient()
   if (!client || !(await client.auth.getSession()).data.session) throw Error('Open the reset link from your email to continue.')
   const {error} = await client.auth.updateUser({password})
   if (error) throw error
   setDone(true)
   setMessage('Your password has been updated.')
  } catch (e) {setMessage(e instanceof Error ? e.message : 'Please try again.')}
 }
 return <main className="company-pages-app company-pages-main study-info"><section className="company-offer email-access"><h1>Reset your password</h1>
 {!done && <form onSubmit={reset}><label>New password<input required minLength={8} type="password" name="password" autoComplete="new-password"/></label><button className="company-claim">Save password</button></form>}
 <p role="status">{message}</p><Link to="/companies">Browse companies</Link></section></main>
}

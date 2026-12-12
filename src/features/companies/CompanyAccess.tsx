import AccountMenu from './AccountMenu'
import { useEffect, useState } from 'react'
import Brand from '../../components/Brand'
import { Link, useParams } from 'react-router'
import CompanyMark from '../../components/CompanyMark'
import { companyCatalog, generalQuestionCatalog } from './companyCatalog'
import CompanyPage from './CompanyPage'
import type { Question } from '../../domain/types'

import { accountFetch } from './emailAuth'

const byId = new Map(generalQuestionCatalog.map(q => [q.id, q]))
type Access = { state: 'loading' | 'anonymous' | 'unclaimed' | 'error' } | { state: 'active'; questions: Question[] }

export default function CompanyAccess() {
 const { slug } = useParams()
 const company = companyCatalog.find(c => c.slug === slug)
 return company ? <Gate key={company.id} company={company} /> : <CompanyPage catalog={[]} />
}

function Gate({company}: {company: typeof companyCatalog[number]}) {
 const [access, setAccess] = useState<Access>({state:'loading'})
 const [attempt, setAttempt] = useState(0)
 const path = '/companies/' + company.slug
 useEffect(() => {
  const controller = new AbortController()
  async function load() {
   setAccess({state:'loading'})
   try {
    const response = await accountFetch('/api' + path, {signal:controller.signal, cache:'no-store'})
    if (response.status === 401) return setAccess({state:'anonymous'})
    if (response.status === 403) return setAccess({state:'unclaimed'})
    if (!response.ok) throw Error()
    const {ids} = await response.json() as {ids:string[]}
    const questions = ids.map(id => {
     const question = byId.get(id)
     if (!question) throw Error()
     return question
    })
    if (!controller.signal.aborted) setAccess({state:'active', questions})
   } catch {
    if (!controller.signal.aborted) setAccess({state:'error'})
   }
  }
  void load()
  return () => controller.abort()
 }, [path, attempt])
 if (access.state === 'active') return <CompanyPage catalog={[{...company, questions:access.questions}]} />
 return <div className="company-pages-app company-detail-page">
  
  <header className="company-pages-header"><Link to="/" aria-label="PlacementSheet home"><Brand /></Link><nav><Link to="/sheet">Free DSA sheet</Link><Link to="/companies">All companies</Link></nav><AccountMenu login={'/signin?company='+company.id}/></header>
  <main className="company-pages-main company-detail-layout">
   <section className="company-detail-hero"><CompanyMark className="company-detail-mark" id={company.id}/><h1>{company.name} DSA questions</h1><p>{company.questionCount} practice questions</p></section>
   <section className="company-offer">
    <p className="company-free-badge">PlacementSheet Premium</p>
    <h2>Unlock the full {company.name} catalog</h2>
    <p>All nine catalogs for one month. No auto-renewal.</p>
    <p className="company-offer-price"><small>Planned price <s>₹199</s></small> <strong>₹49</strong></p>
    <p><Link to="/checkout">Preview checkout</Link> · Payments open soon.</p>
    {access.state === 'loading' && <p role="status">Checking your access…</p>}
    {access.state === 'error' && <><p role="alert">We couldn’t load your access.</p><button onClick={() => setAttempt(n => n + 1)}>Try again</button></>}
    {access.state === 'anonymous' && <Link className="company-claim" to={'/signin?company=' + company.id}>Sign in to continue</Link>}
    {access.state === 'unclaimed' && <Link className="company-claim" to="/checkout">View launch offer</Link>}
    <p><a href="https://placementsheet.gleamingmorel128.chatgpt.site/companies">Access an earlier ChatGPT claim</a></p>
   </section>
  </main>
 </div>
}

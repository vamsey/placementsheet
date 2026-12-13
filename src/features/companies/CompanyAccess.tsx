import {Crown,X} from 'lucide-react'
import {Plans} from '../Checkout'
import {useRef} from 'react'
import {useNavigate} from 'react-router'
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
 const modal=useRef<HTMLDialogElement>(null)
 const navigate=useNavigate()
 const [plan,select]=useState('monthly')
 useEffect(()=>{
  const el=modal.current
  if(el && (access.state==='anonymous'||access.state==='unclaimed')){
   el.showModal()
   return ()=>el.close()
  }
 },[access.state])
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
   {access.state==='loading'&&<p role="status">Checking your access…</p>}
   {access.state==='error'&&<button onClick={()=>setAttempt(n=>n+1)}>Retry loading catalog</button>}
   <dialog ref={modal} className="ps-upgrade" aria-labelledby="upgrade-title" onCancel={()=>navigate('/companies',{replace:true})}>
    <button className="ps-dismiss" aria-label="Close" onClick={()=>navigate('/companies',{replace:true})}><X size={19}/></button>
    <div className="ps-tier"><Crown size={17}/> PlacementSheet Premium</div>
    <h2 id="upgrade-title">Upgrade to Premium</h2>
    <p>Practice all {company.questionCount} {company.name} questions and get access to the other eight company catalogs. Your progress syncs with the free sheet.</p>
    <Plans plan={plan} select={select}/>
    <Link className="ps-upgrade-action" to={(access.state==='anonymous'?'/signin?from=checkout&':'/checkout?')+'plan='+plan+'&pack='+company.slug}>
     {access.state==='anonymous'?'Sign in to upgrade':'Upgrade to Premium'} · {plan==='monthly'?'₹49':'₹99'}
    </Link>
    <footer>One payment · No auto-renewal</footer>
   </dialog>
  </main>
 </div>
}

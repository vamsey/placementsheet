import {X} from 'lucide-react'
import {Plans,PremiumIntro} from '../Checkout'
import {useRef} from 'react'

import AccountMenu from './AccountMenu'
import { useEffect, useState } from 'react'
import Brand from '../../components/Brand'
import { Link, Navigate, useParams } from 'react-router'
import CompanyMark from '../../components/CompanyMark'
import { companyCatalog, generalQuestionCatalog } from './companyCatalog'
import CompanyPage from './CompanyPage'
import type { Question } from '../../domain/types'

import { accountFetch,emailClient } from './emailAuth'

const byId = new Map(generalQuestionCatalog.map(q => [q.id, q]))
type SourceRow={id:string;slug:string;title:string;difficulty:Question['difficulty'];topics:string[];scores:Record<string,number>}
export function mergePack(ids:string[],rows:SourceRow[]=[]){
 const source=new Map(rows.map(row=>[row.id,row]))
 const seen=new Set<string>()
 const questions:Question[]=[]
 for(const id of new Set([...ids,...source.keys()])){
  const row=source.get(id)
  const saved=byId.get(id)
  if(!row&&!saved)throw Error('Unknown catalog question')
  const url=saved?.platformLinks.find(link=>link.platform==='leetcode')?.url
  const slug=url?.split('/problems/')[1]?.split(/[/?#]/)[0]??row?.slug??id
  if(seen.has(slug))continue
  seen.add(slug)
  if(!row){questions.push(saved!);continue}
  const topics=row.topics.length?row.topics:[saved?.topic||'Other']
  questions.push({
   id,title:row.title,topicId:saved?.topicId??'company',topic:topics[0],difficulty:row.difficulty,
   pattern:topics.slice(1).join(', '),topics,scores:row.scores,companies:[],
   platformLinks:[{platform:'leetcode',url:'https://leetcode.com/problems/'+row.slug+'/'},...(saved?.platformLinks.filter(link=>link.platform!=='leetcode')??[])]
  } as Question)
 }
 return questions
}
type Access = { state: 'loading' | 'expired' | 'unclaimed' | 'error' } | { state: 'active'; questions: Question[] }

export default function CompanyAccess() {
 const { slug } = useParams()
 const company = companyCatalog.find(c => c.slug === slug)
 return company ? <Gate key={company.id} company={company} /> : <CompanyPage catalog={[]} />
}

function Gate({company}: {company: typeof companyCatalog[number]}) {
 const [access, setAccess] = useState<Access>({state:'loading'})
 const modal=useRef<HTMLDialogElement>(null)
 const [preview,setPreview]=useState<Question[]>([])
 const [plan,select]=useState('monthly')

 const [attempt, setAttempt] = useState(0)
 const path = '/companies/' + company.slug
 useEffect(() => {
  const controller = new AbortController()
  async function load() {
   setAccess({state:'loading'})
   try {
    const response = await accountFetch('/api' + path, {signal:controller.signal, cache:'no-store'})
    if(response.status===401)return setAccess({state:'expired'})
    if(response.status===403){
     const sample=await accountFetch('/api/preview/'+company.slug,{signal:controller.signal})
     if(sample.status===401)return setAccess({state:'expired'})
     if(!sample.ok)throw Error()
     void emailClient().then(async client=>{
      const visitor=localStorage.getItem('ps-browser')
      if(visitor&&navigator.doNotTrack!=='1')await client.rpc('ps_track',{visitor,step:'preview'})
     }).catch(()=>{})
     setPreview(mergePack([], (await sample.json()).rows))
     return setAccess({state:'unclaimed'})
    }
    if (!response.ok) throw Error()
    const {ids,rows} = await response.json() as {ids:string[];rows?:SourceRow[]}
    const questions=mergePack(ids,rows)
    if (!controller.signal.aborted) setAccess({state:'active', questions})
   } catch {
    if (!controller.signal.aborted) setAccess({state:'error'})
   }
  }
  void load()
  return () => controller.abort()
 }, [path, attempt])
 if(access.state==='expired')return <Navigate replace to={'/signin?company='+company.slug+'&reauth=1'}/>
 if (access.state === 'active') return <CompanyPage catalog={[{...company, questions:access.questions}]} />
 if(access.state==="loading"||access.state==="error")return <div className="company-pages-app company-detail-page">
  
  <header className="company-pages-header"><Link to="/" aria-label="PlacementSheet home"><Brand /></Link><nav><Link to="/sheet">Free DSA sheet</Link><Link to="/companies">All companies</Link></nav><AccountMenu login={'/signin?company='+company.id}/></header>
  <main className="company-pages-main company-detail-layout">
   <section className="company-detail-hero"><CompanyMark className="company-detail-mark" id={company.id}/><h1>{company.name} DSA questions</h1><p>{company.questionCount?.toLocaleString('en-IN')} practice questions</p></section>
   {access.state==='loading'&&<p role="status">Checking your access…</p>}
   {access.state==='error'&&<button onClick={()=>setAttempt(n=>n+1)}>Retry loading catalog</button>}
  </main></div>
 return <>
  <CompanyPage catalog={[{...company,questions:preview}]} unlock={()=>modal.current?.showModal()}/>
   <dialog ref={modal} className="ps-upgrade" aria-labelledby="upgrade-title">
    <button className="ps-dismiss" aria-label="Close" onClick={()=>modal.current?.close()}><X size={19}/></button>
    <PremiumIntro company={company.name}/>
    <Plans plan={plan} select={select}/>
    <Link className="ps-upgrade-action" to={'/checkout?plan='+plan+'&pack='+company.slug}>
     Continue to checkout · {plan==='monthly'?'₹9':'₹99'}
    </Link>
    <footer>One payment · No auto-renewal</footer>
   </dialog></>
}

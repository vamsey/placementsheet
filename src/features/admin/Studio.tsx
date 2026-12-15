import {useEffect,useState} from 'react'
import Admin,{type Workspace} from './Admin'
import EmailForm from '../companies/EmailForm'
import {emailClient,signOut} from '../companies/emailAuth'
import {currentStudent} from '../sheet/studyStorage'
import Brand from '../../components/Brand'
import {parseRecord,type Question} from './questions'
import './studio.css'

type Student={id:string;name:string;email:string;joined:string;verified:boolean;login:string|null;premium:string|null}
type Snapshot={accounts:Student[];guests:{day:number;week:number;month:number};base:Workspace['base'];rows:Question[]}
const date=(value:string|null)=>value?new Date(value).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'}):'Never'

export default function Studio(){
 const [data,setData]=useState<Snapshot>()
 const [message,setMessage]=useState('')
 const [library,setLibrary]=useState(false)
 useEffect(()=>{
  if(!currentStudent)return
  let active=true
  void emailClient().then(async client=>{
   const {data,error}=await client.rpc('ps_admin')
   if(!active)return
   if(error){setMessage(error.code==='42501'?'Only the verified owner can access this area.':'Could not load the admin workspace. Retry in a moment.');return}
   setData({...data,rows:data.rows.map(parseRecord)})
  }).catch(()=>{if(active)setMessage('Unable to load your workspace. Please refresh.')})
  return ()=>{active=false}
 },[])
 async function persist(records:Question[]){
  const {error}=await (await emailClient()).rpc('ps_save',{records})
  if(error)throw Error('Changes were not confirmed. Check your connection and owner access before retrying.')
  setData(previous=>previous&&({...previous,rows:[...previous.rows.filter(q=>!records.some(r=>r.id===q.id)),...records]}))
 }
 return <div className="admin-app studio">
  <header className="admin-header"><a href="/"><Brand/></a><a className="admin-view-site" href="/sheet">View sheet ↗</a>
   {currentStudent&&<button className="admin-button" onClick={()=>void signOut().catch(()=>setMessage('Sign out failed. Please try again.'))}>Sign out</button>}</header>
  {!data?<main className="studio-lock"><p className="admin-eyebrow">PRIVATE WORKSPACE</p><h1>PlacementSheet admin</h1>
   {!currentStudent?<><p>Sign in with your verified owner account.</p><EmailForm path="/admin" onSuccess={()=>location.replace('/admin')}/></>:<p role="status">{message||'Checking owner access…'}</p>}
   {message&&<button className="admin-button" onClick={()=>location.reload()}>Retry</button>}
  </main>:<>
   <div className="studio-nav"><button aria-pressed={!library} onClick={()=>setLibrary(false)}>Audience</button><button aria-pressed={library} onClick={()=>setLibrary(true)}>Question manager</button></div>
   {message&&<p role="alert">{message}</p>}
   <div hidden={!library}><Admin workspace={{rows:data.rows,base:data.base,persist}}/></div>
   {!library&&<Audience data={data}/>}
  </>}
 </div>
}
function Growth(){
 const [metrics,setMetrics]=useState<Record<string,string|number>>()
 useEffect(()=>{
  void emailClient().then(async client=>{
   const {data,error}=await client.rpc('ps_growth')
   setMetrics(error?{}:data)
  }).catch(()=>setMetrics({}))
 },[])
 return <section aria-label="Conversion analytics">
  <h2>Last 30 days</h2>
  <p>Visitors are unique browsers. Conversion measures signed-in checkout accounts that went on to pay. Test purchases are excluded.</p>
  <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(156px,1fr))',gap:10,margin:'16px 0'}}>
   {!metrics?'Loading analytics…':!Object.keys(metrics).length?'Analytics unavailable':Object.entries(metrics).map(([label,value])=><div key={label} style={{background:'#f2f1ff',borderRadius:14,padding:16,color:'#30266a'}}>{label}<strong style={{display:'block',fontSize:25}}>{value}</strong></div>)}
  </div>
 </section>
}
function Audience({data}:{data:Snapshot}){
 const [filter,setFilter]=useState(0)
 const [query,setQuery]=useState('')
 const [page,setPage]=useState(0)
 const [period,setPeriod]=useState<'day'|'week'|'month'>('month')
 const groups=[data.accounts,data.accounts.filter(a=>a.verified&&a.login),data.accounts.filter(a=>a.premium),data.accounts.filter(a=>!a.verified)]
 const list=groups[filter].filter(a=>[a.name,a.email].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
 return <main className="admin-main"><Growth/>
  <div className="admin-title-row"><div><p className="admin-eyebrow">PLACEMENTSHEET · OWNER</p><h1>Audience</h1><p>Accounts and anonymous activity are measured separately.</p></div><button className="admin-button" onClick={()=>location.reload()}>Refresh</button></div>
  <section className="studio-guest"><div><p>Guest browsers</p><strong>{data.guests[period]}</strong></div>
   <p>Distinct browsers seen while signed out. A browser can later sign in. Counts start at deployment and exclude visitors who opt out. These are estimates, not individual identities.</p>
   <select aria-label="Guest activity period" value={period} onChange={e=>setPeriod(e.target.value as typeof period)}><option value="day">Last 24 hours</option><option value="week">Last 7 days</option><option value="month">Last 30 days</option></select>
  </section>
  <div className="studio-cards">{['All accounts','Signed in before','Active Premium','Unverified'].map((title,i)=><button key={title} aria-pressed={filter===i} onClick={()=>{setFilter(i);setPage(0)}}>{title}<strong>{groups[i].length}</strong></button>)}</div>
  <section className="admin-library"><div className="admin-library-heading"><div><h2>Student directory</h2><p>Sign-in history shows the last successful login, not who is online.</p></div>
   <input type="search" aria-label="Search students" placeholder="Search name or email" value={query} onChange={e=>{setQuery(e.target.value);setPage(0)}}/></div>
   <div className="admin-table-scroll"><table className="admin-table"><thead><tr><th>Student</th><th>Joined</th><th>Last sign-in</th><th>Verification</th><th>Plan</th></tr></thead>
   <tbody>{list.slice(page*25,page*25+25).map(a=><tr key={a.id}><td><strong>{a.name||'No name'}</strong><small>{a.email}</small></td><td>{date(a.joined)}</td><td>{date(a.login)}</td><td>{a.verified?'Verified':'Pending'}</td><td>{a.premium?'Premium until '+date(a.premium):'Free'}</td></tr>)}</tbody></table></div>
   {!list.length&&<p className="admin-empty">No matching accounts.</p>}
   <div className="admin-pagination"><span>{list.length} results · Page {page+1}</span><div><button className="admin-button" disabled={!page} onClick={()=>setPage(page-1)}>Previous</button><button className="admin-button" disabled={(page+1)*25>=list.length} onClick={()=>setPage(page+1)}>Next</button></div></div>
  </section>
 </main>
}

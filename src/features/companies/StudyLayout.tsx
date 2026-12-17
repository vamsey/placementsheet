import { packCount } from './companyCatalog'
import AccountMenu from './AccountMenu'
import EmailForm from './EmailForm'
import {currentStudent} from '../sheet/studyStorage'
import { useState } from 'react'
import { Navigate, Link, Outlet, useLocation, useSearchParams } from 'react-router'
import { ArrowUpRight, Moon, Sun, ChevronRight } from 'lucide-react'
import Brand from '../../components/Brand'
import CompanyMark from '../../components/CompanyMark'
import { companyRegistry } from '../../data/companyRegistry'

import '../sheet/sheet.css'
import './companies.css'
import './studyLayout.css'

export function StudyLayout() {
 const { pathname,search } = useLocation()
 const isAuth=['/signin','/account/reset'].includes(pathname.replace(/\/$/,''))
 const [dark, setDark] = useState(() => {
  try { return localStorage.getItem('placementsheet-theme') === 'dark' } catch { return false }
 })
 if(!currentStudent && /^\/companies(?:\/|$)/i.test(pathname)){
  const slug=pathname.split('/')[2]?.toLowerCase()
  return <Navigate replace to={slug?'/signin?company='+encodeURIComponent(slug):'/signin?from=companies'}/>
 }
 function toggleTheme() {
  setDark(!dark)
  try { localStorage.setItem('placementsheet-theme', dark ? 'light' : 'dark') } catch { /* Session only */ }
 }
 return <div className={isAuth?"sheet-app study-layout account-page":"sheet-app study-layout"} data-theme={dark ? 'dark' : 'light'}>
  {!/^\/companies(?:\/[^/]+)?\/?$/.test(pathname) && <header className="sheet-header">
   <Link to="/"><Brand /></Link>
   {!isAuth&&<nav aria-label="Learning navigation">
    <Link to="/dashboard" aria-current={pathname==='/dashboard'?'page':undefined}>Dashboard</Link>
    <Link to="/sheet" aria-current={pathname==='/sheet'?'page':undefined}>DSA collection</Link>
    <Link to="/companies" className={pathname.startsWith('/companies') ? '' : 'sheet-company-nav'} aria-current={pathname.startsWith('/companies') ? 'page' : undefined}>Companies <ArrowUpRight size={14}/></Link>
   </nav>}
   <button className="sheet-theme" aria-label="Dark mode" aria-pressed={dark} onClick={toggleTheme}>{dark ? <Sun size={17}/> : <Moon size={17}/>}</button>
  {!isAuth&&<AccountMenu login={pathname==='/checkout'?'/signin?'+new URLSearchParams({...Object.fromEntries(new URLSearchParams(search)),from:'checkout'}):undefined}/>}</header>}
  <Outlet/>
 </div>
}

export function SignIn() {
 const [params] = useSearchParams()
 const company = companyRegistry.find(entry => entry.id === (params.get('company')||params.get('pack')))
 const destination = company && params.get('from')!=='checkout' ? '/companies/' + company.id : params.get('from')==='sheet'?'/sheet':params.get('from')==='companies'?'/companies':params.get('from')==='checkout'?'/checkout?'+params.toString():'/dashboard'
 if(currentStudent && !params.has("reauth"))return <Navigate replace to={destination}/>
 const featured = [company ?? companyRegistry[0], ...companyRegistry.filter(entry => ['amazon','microsoft','razorpay'].includes(entry.id) && entry.id !== (company??companyRegistry[0]).id)].slice(0,3)
 return <main className="auth-split">
  <aside className="auth-art" aria-hidden="true">
   <div className="auth-deck">
    <p className="auth-eyebrow">COMPANY PRACTICE</p>
    <h2>Pick up where<br/>you left off.</h2>
    <p>Keep your progress, bookmarks and revision notes together across devices.</p>
    {featured.map(entry => <div key={entry.id}><CompanyMark id={entry.id} className="company-card-mark"/><strong>{entry.name}</strong><span>{packCount(entry.id).toLocaleString('en-IN')} questions</span><ChevronRight size={16}/></div>)}
   </div>
  </aside>
  <section className="auth-form">
   <EmailForm company={company?.name} path={destination} onSuccess={()=>location.replace(destination)}/>
   <footer><Link to="/sheet">Free DSA sheet</Link><Link to="/privacy">Privacy</Link></footer>
  </section>
 </main>
}

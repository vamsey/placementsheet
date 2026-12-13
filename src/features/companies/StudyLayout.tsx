import { publicCounts } from '../admin/questions'
import AccountMenu from './AccountMenu'
import EmailForm from './EmailForm'
import {currentStudent} from '../sheet/studyStorage'
import { useState } from 'react'
import { Navigate, Link, Outlet, useLocation, useSearchParams } from 'react-router'
import { ArrowUpRight, Moon, Sun, Sparkles } from 'lucide-react'
import Brand from '../../components/Brand'
import CompanyMark from '../../components/CompanyMark'
import { companyRegistry } from '../../data/companyRegistry'
import counts from '../../data/companyCounts.json'
import '../sheet/sheet.css'
import './companies.css'
import './studyLayout.css'

export function StudyLayout() {
 const { pathname } = useLocation()
 const [dark, setDark] = useState(() => {
  try { return localStorage.getItem('placementsheet-theme') === 'dark' } catch { return false }
 })
 function toggleTheme() {
  setDark(!dark)
  try { localStorage.setItem('placementsheet-theme', dark ? 'light' : 'dark') } catch { /* Session only */ }
 }
 return <div className="sheet-app study-layout" data-theme={dark ? 'dark' : 'light'}>
  {!/^\/companies(?:\/[^/]+)?\/?$/.test(pathname) && <header className="sheet-header">
   <Link to="/"><Brand /></Link>
   <nav aria-label="Learning navigation">
    <Link to="/dashboard" aria-current={pathname==='/dashboard'?'page':undefined}>Dashboard</Link>
    <Link to="/sheet" aria-current={pathname==='/sheet'?'page':undefined}>DSA collection</Link>
    <Link to="/companies" className={pathname.startsWith('/companies') ? '' : 'sheet-company-nav'} aria-current={pathname.startsWith('/companies') ? 'page' : undefined}>Companies <ArrowUpRight size={14}/></Link>
   </nav>
   <button className="sheet-theme" aria-label="Dark mode" aria-pressed={dark} onClick={toggleTheme}>{dark ? <Sun size={17}/> : <Moon size={17}/>}</button>
  {!/^\/signin\/?$/.test(pathname)&&<AccountMenu login={pathname==='/checkout'?'/signin?from=checkout':undefined}/>}</header>}
  <Outlet/>
 </div>
}

export function SignIn() {
 const [params] = useSearchParams()
 const company = companyRegistry.find(entry => entry.id === params.get('company'))
 const destination = company ? '/companies/' + company.id : params.get('from')==='sheet'?'/sheet':params.get('from')==='companies'?'/companies':params.get('from')==='checkout'?'/checkout?'+params.toString():'/dashboard'
 if(currentStudent)return <Navigate replace to={destination}/>
 const featured = [company ?? companyRegistry[0], ...companyRegistry.filter(entry => ['amazon','microsoft','zoho'].includes(entry.id) && entry.id !== company?.id)].slice(0,3)
 return <main className="auth-split">
  <aside className="auth-art" aria-hidden="true">
   <div className="auth-deck">
    <Sparkles size={32}/><h2>Company practice</h2>
    {featured.map(entry => <div key={entry.id}><CompanyMark id={entry.id} className="company-card-mark"/><strong>{entry.name}</strong><span>{publicCounts[entry.id]??counts[entry.id]} questions</span></div>)}
   </div>
  </aside>
  <section className="auth-form">
   <p className="auth-kicker">PlacementSheet account</p>
   <h1>Welcome to PlacementSheet</h1>
   <p>{company ? 'Continue to '+company.name+' · Premium from ₹49' : 'Guest work stays separate. Import your own progress from the dashboard.'}</p>
   <EmailForm path={destination} onSuccess={()=>location.replace(destination)}/>
   <Link to="/sheet">Return to the free sheet</Link>
  </section>
 </main>
}

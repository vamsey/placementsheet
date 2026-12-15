import {currentStudent, initializeStudy } from './features/sheet/studyStorage'
const Dashboard = lazy(()=>import('./features/Dashboard'))
import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import {emailClient} from "./features/companies/emailAuth"
import {useEffect} from "react"
import { BrowserRouter, useLocation, Link, Route, Routes } from 'react-router'
import '@fontsource-variable/schibsted-grotesk/wght.css'
import './styles.css'
import { initializeCatalog } from './features/admin/content'
const Landing=lazy(()=>import('./features/landing/Landing'))
import { StudyLayout, SignIn } from './features/companies/StudyLayout'

const Sheet = lazy(() => import('./features/sheet/Sheet'))
const Admin = lazy(() => import('./features/admin/Studio'))
const CompaniesPage = lazy(() => import('./features/companies/CompaniesPage'))
const CompanyPage = lazy(() => import('./features/companies/CompanyAccess'))

const ResetPassword = lazy(() => import('./features/companies/ResetPassword'))

function InfoPage({ missing = false }: { missing?: boolean }) {
 return <div><main className="sheet-main study-info">
   {missing ? <div><h1>Page not found</h1><p>Open the practice sheet or return to the homepage.</p></div> : <div>
    <h1>Privacy at PlacementSheet</h1>
    <p>Guest progress stays in this browser. Signed-in progress, notes and bookmarks are cached on this device and stored in Supabase under your account. Clear site data on shared devices after signing out.</p>
    <p>For anonymous visits we count browsers using a random local ID. Guest records expire after 30 days of inactivity. Enable Do Not Track to opt out. We count unique browsers and previews for 30 days. Signed-in checkout visits are linked to account IDs to measure conversion. Referral links are remembered for this tab and linked to your account at sign-in. A first live purchase earns the inviter seven days of Premium.</p>
    <p>Supabase Auth handles your name, email and password. Premium access uses your account ID and expiry date. Razorpay processes checkout. We share your account ID with Razorpay and store live order and payment IDs to verify access. External practice sites have separate privacy policies.</p>
   </div>}
   <Link  to="/sheet">Open free sheet</Link>
  </main>
 </div>
}

function Activity(){
 const {pathname}=useLocation()
 useEffect(()=>{
  if(pathname==='/admin'||pathname.startsWith('/account'))return
  const label=pathname.split('/').filter(Boolean).pop()
  if(label&&pathname!=='/sheet'&&pathname!=='/companies')document.title=(label==='tcs'?'TCS':label[0].toUpperCase()+label.slice(1))+(pathname.startsWith('/companies/')?' DSA interview questions':'')+' | PlacementSheet'
  else if(pathname==='/sheet')document.title='Free A-Z DSA practice sheet | PlacementSheet'
  else if(pathname==='/companies')document.title='Company-wise DSA questions | PlacementSheet'
  else document.title='PlacementSheet | Free DSA practice for placements'
  const canonical=document.querySelector<HTMLLinkElement>('link[rel=canonical]')
  if(canonical)canonical.href='https://placementsheet.pages.dev'+pathname
  void (async()=>{
   const client=await emailClient()
   const ref=new URLSearchParams(location.search).get('ref')
   if(ref&&/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(ref)&&!sessionStorage.getItem('ps-invite'))sessionStorage.setItem('ps-invite',ref)
   const token=sessionStorage.getItem('ps-invite')
   if(token&&currentStudent?.email_confirmed_at){
    const {error}=await client.rpc('ps_attribute',{token})
    if(!error)sessionStorage.removeItem('ps-invite')
   }
   if(navigator.doNotTrack==='1')return
   const visitor=localStorage.getItem('ps-browser')||crypto.randomUUID()
   localStorage.setItem('ps-browser',visitor)
   await client.rpc('ps_track',{visitor,step:'visit'})
   if(pathname==='/checkout'&&currentStudent)await client.rpc('ps_track',{visitor,step:'checkout'})
  })().catch(()=>{})
 },[pathname])
 return null
}

const root=document.getElementById('root')!
root.textContent='Loading PlacementSheet…'
root.className='route-loading'
initializeStudy().then(initializeCatalog).finally(()=>root.classList.remove('route-loading')).finally(()=>createRoot(document.getElementById('root')!).render(
 <StrictMode>
  <BrowserRouter><Activity/>
   <Suspense fallback={<p className="route-loading" role="status">Loading PlacementSheet…</p>}>
    <Routes>
     <Route path="/admin" element={<Admin />} />
     <Route path="/sheet" element={<Sheet />} />
     <Route path="/" element={<Landing />} />
     <Route element={<StudyLayout />}>
     <Route path="/dashboard" element={<Dashboard />} /><Route path="/checkout" element={<Dashboard checkout />} />
     <Route path="/signin" element={<SignIn />} />
     <Route path="/companies" element={<CompaniesPage />} />
     <Route path="/companies/:slug" element={<CompanyPage />} />

     <Route path="/account/reset" element={<ResetPassword />} /><Route path="/privacy" element={<InfoPage />} />
     <Route path="*" element={<InfoPage missing />} />
     </Route>
    </Routes>
   </Suspense>
  </BrowserRouter>
 </StrictMode>,
))


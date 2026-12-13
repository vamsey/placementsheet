import { initializeStudy } from './features/sheet/studyStorage'
const Dashboard = lazy(()=>import('./features/Dashboard'))
import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Link, Route, Routes } from 'react-router'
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
    <p>For anonymous visits we count browsers using a random local ID. Guest records expire after 30 days of inactivity. Enable Do Not Track to opt out. Guest counts are separate from account information.</p>
    <p>Supabase Auth handles your name, email and password. Premium access uses your account ID and expiry date. Razorpay processes checkout. We share your account ID with Razorpay and store live order and payment IDs to verify access. External practice sites have separate privacy policies.</p>
   </div>}
   <Link  to="/sheet">Open free sheet</Link>
  </main>
 </div>
}

const root=document.getElementById('root')!
root.textContent='Loading PlacementSheet…'
root.className='route-loading'
initializeStudy().then(initializeCatalog).finally(()=>root.classList.remove('route-loading')).finally(()=>createRoot(document.getElementById('root')!).render(
 <StrictMode>
  <BrowserRouter>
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


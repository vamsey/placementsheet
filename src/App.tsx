import { useState } from 'react'
import Header from './components/Header'
import Hero from './components/Hero'
import Companies from './components/Companies'
import Practice from './components/Practice'
import Workflow from './components/Workflow'
import { Revision, Capabilities, Pricing, FAQ, Closing, Footer } from './components/Marketing'
import Sheet from './features/sheet/Sheet'
import Admin from './features/admin/Admin'

export default function App() {
 if (window.location.pathname.replace(/\/$/, '') === '/admin') return <Admin />
 if (window.location.pathname.replace(/\/$/, '') === '/sheet') return <Sheet />
 return <Landing />
}

function Landing() {
 const [route,setRoute]=useState('All companies')
 return <>
  <a className="skip-link" href="#main">Skip to content</a>
  <Header/>
  <main id="main">
   <Hero/>
   <Companies route={route} onRoute={setRoute}/>
   <Practice route={route} onRoute={setRoute}/>
   <Workflow/>
   <Revision/>
   <Capabilities/>
   <Pricing/>
   <FAQ/>
   <Closing/>
  </main>
  <Footer/>
 </>
}

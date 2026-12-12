import { useRef, useState } from 'react'
import { ArrowUpRight, Menu, X } from 'lucide-react'
import Brand from './Brand'

export default function Header() {
 const [open,setOpen]=useState(false)
 const trigger=useRef<HTMLButtonElement>(null)
 return <header id="top" className="site-header wrap" onKeyDown={e=>{if(e.key==='Escape'){setOpen(false);trigger.current?.focus()}}}>
  <a className="brand" href="#top" aria-label="Loopwise home"><Brand/></a>
  <nav id="primary-navigation" className={open?'is-open':''} aria-label="Main navigation" onClick={()=>setOpen(false)}>
   <a href="/sheet">DSA sheet</a><a href="#practice">Practice</a><a href="#companies">Company prep</a><a href="#workflow">The daily loop</a><a href="#pricing">Pricing</a>
  </nav>
  <button ref={trigger} className="mobile-toggle" aria-label={open?'Close menu':'Open menu'} aria-expanded={open} aria-controls="primary-navigation" onClick={()=>setOpen(v=>!v)}>{open?<X size={19}/>:<Menu size={19}/>}</button>
  <a className="button header-cta" href="/sheet" onClick={()=>setOpen(false)}>Start learning <ArrowUpRight size={16}/></a>
 </header>
}

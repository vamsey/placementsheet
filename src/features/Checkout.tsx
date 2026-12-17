import {Crown, ShieldCheck, PartyPopper, ArrowRight} from 'lucide-react'
import CompanyMark from '../components/CompanyMark'
import {companyCatalog} from './companies/companyCatalog'

export function PremiumIntro({company,checkout=false}:{company?:string,checkout?:boolean}){
 const logos=[companyCatalog.find(c=>c.name===company)?.id || 'amazon','microsoft','flipkart','wipro','tcs','infosys']
 return <>
  <div className="ps-banner">
   <div className="ps-tier"><Crown size={18}/> PlacementSheet Premium</div>
   {checkout?<h1>Confirm your plan</h1>:<h2 id="upgrade-title">Unlock every company</h2>}
   <div className="ps-logos">{[...new Set(logos)].slice(0,5).map(id=><CompanyMark key={id} id={id} className="ps-logo"/>)}<span>+{companyCatalog.length-5} more</span></div>
  </div>
  <p>{company?'Start with '+company+' and explore every company catalog.':'Get access to every company catalog.'} Filter by frequency and time range, with progress synced to your free sheet.</p>
 </>
}
import {useSearchParams} from 'react-router'
import './premium.css'
export function Plans({plan,select,disabled=false}:{plan:string,select:(p:string)=>void,disabled?:boolean}){
 return <fieldset className="ps-plans" disabled={disabled} aria-label="Premium plans">
  {['monthly','lifetime'].map(id=>{
   const forever=id==='lifetime'
   return <label key={id} className={plan===id?'picked':''}>
    <input type="radio" name="membership" checked={plan===id} onChange={()=>select(id)}/>
    <span>{forever?'Lifetime':'Monthly'}</span>
    <strong>{forever?'₹99':'₹9'} <s>{forever?'₹499':'₹49'}</s></strong>
    <small>{forever?'Pay once, keep access':'One month of access'}</small>
    <em>{forever?'Best value':'Limited offer'}</em>
   </label>
  })}
 </fieldset>
}
import {useEffect,useState} from 'react'
import {Link} from 'react-router'
import {accountFetch} from './companies/emailAuth'

declare global {
 interface Window { Razorpay?: new(options:Record<string,unknown>)=>{open():void} }
}

async function post(action:string,data:unknown={}) {
 const res=await accountFetch('/api/payments/'+action,{method:'POST',
  headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
 if (!res.ok) throw Error()
 return res.json()
}

export default function Checkout(){
 const [params]=useSearchParams()
 const pack=params.get('pack')
 const company=companyCatalog.find(c=>c.slug===pack)
 const back=company?'/companies/'+company.slug:'/companies'

 const [plan,select]=useState(params.get('plan')==='lifetime'?'lifetime':'monthly')
 const price=plan==='lifetime'?99:9
 const [mode,setMode]=useState('loading')
 const [busy,setBusy]=useState(false)
 const [message,setMessage]=useState('')
 useEffect(()=>{
  let active=true
  accountFetch('/api/payments/config').then(async res=>{
   const value=res.ok?(await res.json()).mode:res.status===401?'signin':'off'
   if(active)setMode(value)
  }).catch(()=>{if(active)setMode('off')})
  return ()=>{active=false}
 },[])
 useEffect(()=>{
  if(mode!=='done')return
  const timer=setTimeout(()=>window.location.replace(back),4000)
  return ()=>clearTimeout(timer)
 },[mode,back])
 async function pay(){
  setBusy(true)
  setMessage('Opening Razorpay…')
  try {
   if(!window.Razorpay)await new Promise<void>((resolve,reject)=>{
    const script=document.createElement('script')
    script.src='https://checkout.razorpay.com/v1/checkout.js'
    script.onload=()=>resolve()
    script.onerror=reject
    document.head.append(script)
   })
   const order=await post('order',{plan})
   if(!window.Razorpay||order.mode!==mode)throw Error()
   new window.Razorpay({
    theme:{color:'#5145df'},key:order.key,order_id:order.order,amount:price*100,currency:'INR',
    name:'PlacementSheet',description:plan==='lifetime'?'Lifetime Premium':'Monthly Premium',
    modal:{ondismiss:()=>{setBusy(false);setMessage('Checkout closed.')}},
    handler:async (data:{razorpay_payment_id:string})=>{
     setMessage('Confirming payment…')
     try {
      const result=await post('verify',data)
      setMessage((result.mode==='test'?'Test payment verified. ':'')+(result.lifetime?'Lifetime Premium is active.':'Monthly Premium is active.'))
      setMode('done')
     }catch{
      setMessage('Payment confirmation pending. Do not pay again. Check your account shortly. Payment ID '+data.razorpay_payment_id)
     }
    }
   }).open()
  }catch{setBusy(false);setMessage('Could not open checkout. Refresh and try again.')}
 }
 if(mode==='done')return <div className="ps-success" role="status">
  <div className="ps-banner"><PartyPopper size={42}/><h1>Welcome to Premium!</h1><div>{message}</div></div>
  <p>All company catalogs are unlocked. Opening {company?company.name+' practice':'your company catalogs'} in a few seconds…</p>
  <a className="ps-upgrade-action" href={back}>Explore {company?.name || 'all companies'} <ArrowRight size={18}/></a>
 </div>
 const ready=mode==='test'||mode==='live'
 return <>
  <PremiumIntro checkout company={company?.name}/>
  {mode==='test'&&<p>Test mode · No charge. Access applies only in the test environment.</p>}
  <Plans plan={plan} select={select} disabled={busy}/>
  {mode==='signin'?<Link className="ps-upgrade-action" to={'/signin?from=checkout&plan='+plan+(company?'&pack='+company.slug:'')}>Sign in to continue</Link>:<>
  <button className="ps-upgrade-action" disabled={!ready||busy} onClick={pay}>{mode==='test'?'Test ₹'+price+' payment':'Pay ₹'+price+' with Razorpay'}</button>
  <p role="status">{message||(ready?'':mode==='loading'?'Checking availability…':'Checkout is currently unavailable.')}</p></>}
  <footer><ShieldCheck size={15}/> One payment · No auto-renewal</footer>
  <Link className="ps-return" to="/sheet">Continue with the free sheet</Link>
 </>
}

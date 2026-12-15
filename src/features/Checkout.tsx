import {useSearchParams} from 'react-router'
import './premium.css'
export function Plans({plan,select,disabled=false}:{plan:string,select:(p:string)=>void,disabled?:boolean}){
 return <fieldset className="ps-plans" disabled={disabled} aria-label="Premium plans">
  {['monthly','lifetime'].map(id=>{
   const forever=id==='lifetime'
   return <label key={id} className={plan===id?'picked':''}>
    <input type="radio" name="membership" checked={plan===id} onChange={()=>select(id)}/>
    <span>{forever?'Lifetime':'Monthly'}</span>
    <strong>{forever?'₹99':'₹49'} <s>{forever?'₹499':'₹99'}</s></strong>
    <small>{forever?'Pay once, keep access':'One month of access'}</small>
    {forever&&<em>Winter Offer</em>}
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
 const back=pack&&/^[a-z0-9-]+$/.test(pack)?'/companies/'+pack:'/companies'
 const [plan,select]=useState(params.get('plan')==='lifetime'?'lifetime':'monthly')
 const price=plan==='lifetime'?99:49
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
    key:order.key,order_id:order.order,amount:price*100,currency:'INR',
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
 if(mode==='signin')return <><Plans plan={plan} select={select}/><p><Link to={'/signin?from=checkout&plan='+plan+(back==='/companies'?'':'&pack='+pack)}>Sign in to continue</Link></p></>
 if(mode==='done')return <><p role="status">{message}</p><Link to={back}>Start practicing</Link></>
 const ready=mode==='test'||mode==='live'
 return <>
  {mode==='test'&&<p>Test mode · No charge. Access applies only in the test environment.</p>}
  <Plans plan={plan} select={select} disabled={busy}/>
  <p>One payment. No automatic renewal.</p>
  <button disabled={!ready||busy} onClick={pay}>{mode==='test'?'Test ₹'+price+' payment':'Pay ₹'+price+' with Razorpay'}</button>
  <p role="status">{message||(ready?'':mode==='loading'?'Checking availability…':'Checkout is currently unavailable.')}</p>
 </>
}

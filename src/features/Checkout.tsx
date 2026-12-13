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
   const order=await post('order')
   if(!window.Razorpay||order.mode!==mode)throw Error()
   new window.Razorpay({
    key:order.key,order_id:order.order,amount:4900,currency:'INR',
    name:'PlacementSheet',description:'One month of Premium',
    modal:{ondismiss:()=>{setBusy(false);setMessage('Checkout closed.')}},
    handler:async (data:{razorpay_payment_id:string})=>{
     setMessage('Confirming payment…')
     try {
      const result=await post('verify',data)
      setMessage(result.mode==='test'?'Test payment verified. Premium access is unchanged.':'Premium is active for one month.')
      setMode('done')
     }catch{
      setMessage('Payment confirmation pending. Do not pay again. Check your account shortly. Payment ID '+data.razorpay_payment_id)
     }
    }
   }).open()
  }catch{setBusy(false);setMessage('Could not open checkout. Refresh and try again.')}
 }
 if(mode==='signin')return <p><Link to="/signin?from=checkout">Sign in to continue</Link></p>
 if(mode==='done')return <><p role="status">{message}</p><Link to="/companies">Browse company catalogs</Link></>
 const ready=mode==='test'||mode==='live'
 return <>
  {mode==='test'&&<p>Owner test only. No real charge or Premium activation.</p>}
  <button disabled={!ready||busy} onClick={pay}>{mode==='test'?'Test ₹49 payment':'Pay ₹49 with Razorpay'}</button>
  <p role="status">{message||(ready?'':mode==='loading'?'Checking availability…':'Checkout is currently unavailable.')}</p>
 </>
}

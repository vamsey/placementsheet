import {createHmac,webcrypto} from 'node:crypto'
import {it,expect,vi,afterEach} from 'vitest'
import {render,screen,fireEvent} from '@testing-library/react'
import {MemoryRouter} from 'react-router'
import Checkout from '../src/features/Checkout'
import worker from './worker.js'

const env={RAZORPAY_MODE:'test',RAZORPAY_KEY_ID:'rzp_test_fake',RAZORPAY_KEY_SECRET:'fake',RAZORPAY_WEBHOOK_SECRET:'hook'}
vi.mock('../src/features/companies/emailAuth',()=>({
 accountFetch:(path,options)=>worker.fetch(new Request('https://example.org'+path,{
  ...options,headers:{authorization:'Bearer mock'}}),env)
}))
afterEach(()=>vi.unstubAllGlobals())

it.each(['success','forged','wrong user','non-owner'])('checkout through worker: %s',async scenario=>{
 vi.stubGlobal('crypto',webcrypto)
 let order,options
 const api=vi.fn(async(url,init)=>{
  if(url.endsWith('/auth/v1/user'))return Response.json({id:'user1',email_confirmed_at:true})
  if(url.endsWith('/ps_is_owner'))return Response.json(scenario!=='non-owner')
  if(url.endsWith('/orders')){
   order={...JSON.parse(init.body),id:'order_1'}
   return Response.json(order)
  }
  if(url.endsWith('/orders/order_1'))return Response.json(scenario==='wrong user'?{...order,notes:{...order.notes,uid:'user2'}}:order)
  if(url.endsWith('/payments/pay_1'))return Response.json({id:'pay_1',order_id:'order_1',amount:4900,currency:'INR',status:'captured',amount_refunded:0})
  throw Error('Unexpected call')
 })
 vi.stubGlobal('fetch',api)
 vi.stubGlobal('Razorpay',class {
  constructor(opts){options=opts}
  open(){
   options.handler({razorpay_payment_id:'pay_1',razorpay_order_id:'order_1',
    razorpay_signature:createHmac('sha256',scenario==='forged'?'wrong':'fake').update('order_1|pay_1').digest('hex')})
  }
 })
 render(<MemoryRouter><Checkout/></MemoryRouter>)
 if(scenario==='non-owner'){
  await screen.findByText(/currently unavailable/)
  expect(screen.getByRole('button')).toBeDisabled()
  expect(api).toHaveBeenCalledTimes(2)
  return
 }
 fireEvent.click(await screen.findByRole('button',{name:/Test ₹49/}))
 await screen.findByText(scenario==='success'?/Test payment verified/:/confirmation pending/)
 expect(order).toMatchObject({amount:4900,currency:'INR',notes:{uid:'user1'}})
 expect(options).toMatchObject({key:'rzp_test_fake',order_id:'order_1',amount:4900})
 expect(api.mock.calls.some(([url])=>url.includes('ps_record_payment'))).toBe(false)
})

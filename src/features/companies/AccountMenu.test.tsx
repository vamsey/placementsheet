import {render,screen,fireEvent} from '@testing-library/react'
import {it,expect,vi} from 'vitest'
import AccountMenu,{studentName} from './AccountMenu'
const state=vi.hoisted(()=>({currentStudent:null as null|{id:string,email:string,user_metadata:{name:string}},useSyncStatus:()=> 'Synced'}))
vi.mock('../sheet/studyStorage',()=>state)
const rpc=vi.hoisted(()=>vi.fn().mockResolvedValue({data:false}))
vi.mock('./emailAuth',()=>({signOut:vi.fn(),emailClient:async()=>({rpc,from:()=>{throw Error()}})}))
import {signOut} from './emailAuth'

it('keeps the guest sheet public with a return link',()=>{
 state.currentStudent=null
 render(<AccountMenu login="/signin?from=sheet"/>)
 expect(screen.getByRole('link',{name:'Sign in'})).toHaveAttribute('href','/signin?from=sheet')
})
it('shows a single initial, identity, sync, accessible dismissal and logout',()=>{
 state.currentStudent={id:'1',user_metadata:{name:'  vamsi  '},email:'student@example.test'}
 render(<AccountMenu/>)
 const trigger=screen.getByRole('button',{name:'Account for vamsi'})
 expect(trigger).toHaveTextContent(/^V$/)
 fireEvent.click(trigger)
 expect(screen.getByText('student@example.test')).toBeVisible()
 expect(screen.getByText('Synced')).toBeVisible()
 fireEvent.keyDown(document,{key:'Escape'})
 expect(trigger).toHaveFocus()
 expect(screen.queryByText('Sign out')).toBeNull()
 fireEvent.click(trigger)
 fireEvent.pointerDown(document.body)
 expect(trigger).toHaveAttribute('aria-expanded','false')
 fireEvent.click(trigger)
 fireEvent.click(screen.getByText('Sign out'))
 expect(signOut).toHaveBeenCalledOnce()
})
it('uses a Google display name or an email fallback',()=>{
 expect(studentName({user_metadata:{full_name:'Sam Lee'}})).toBe('Sam Lee')
 expect(studentName({user_metadata:{name:' '},email:'first@example.test'})).toBe('first')
})

it('shows the navbar Admin link only after server confirmation',async()=>{
 state.currentStudent={id:'owner',email:'owner@example.test',user_metadata:{name:'Owner'}}
 rpc.mockResolvedValue({data:true})
 render(<AccountMenu/>)
 expect(await screen.findByRole('link',{name:'Admin'})).toHaveAttribute('href','/admin')
 expect(rpc).toHaveBeenCalledWith('ps_is_owner')
 fireEvent.click(screen.getByRole('button',{name:'Account for Owner'}))
 expect(screen.queryByText('Explore Premium')).toBeNull()
})

import { render, screen, fireEvent } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import EmailForm from './EmailForm'

const {signUp,signInWithPassword} = vi.hoisted(()=>({signUp:vi.fn(),signInWithPassword:vi.fn()}))
vi.mock('./emailAuth',()=>({emailClient:async()=>({auth:{signUp,signInWithPassword}})}))

it('registers the name and returns the verification email to the selected company',async()=>{
 signUp.mockResolvedValue({data:{session:null},error:null})
 const success = vi.fn()
 render(<EmailForm path="/companies/amazon" onSuccess={success}/>)
 fireEvent.click(screen.getByRole('button',{name:'Create an account'}))
 fireEvent.change(screen.getByLabelText('Name'),{target:{value:'Student'}})
 fireEvent.change(screen.getByLabelText('Email'),{target:{value:'student@example.test'}})
 fireEvent.change(screen.getByLabelText('Password'),{target:{value:'sample-pass-123'}})
 fireEvent.click(screen.getByRole('button',{name:'Create account'}))
 expect(await screen.findByRole('status')).toHaveTextContent('Check your email')
 expect(signUp).toHaveBeenCalledWith({email:'student@example.test',password:'sample-pass-123',options:{data:{name:'Student'},emailRedirectTo:location.origin+'/companies/amazon'}})
 expect(success).not.toHaveBeenCalled()
})

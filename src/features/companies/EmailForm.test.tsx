import { render, screen, fireEvent } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import EmailForm from './EmailForm'

const {signUp,signInWithPassword,verifyOtp} = vi.hoisted(()=>({verifyOtp:vi.fn(),signUp:vi.fn(),signInWithPassword:vi.fn()}))
vi.mock('./emailAuth',()=>({authUrl:'',publishableKey:'',emailClient:async()=>({auth:{signUp,signInWithPassword,verifyOtp}})}))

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
 expect(screen.queryByLabelText('Password')).toBeNull()
 const input=screen.getByLabelText('Verification code')
 fireEvent.change(input,{target:{value:'012345'}})
 verifyOtp.mockResolvedValueOnce({error:{message:'invalid'}})
 fireEvent.click(screen.getByText('Verify and continue'))
 await screen.findByText(/Invalid or expired/)
 expect(success).not.toHaveBeenCalled()
 verifyOtp.mockResolvedValueOnce({data:{session:{}}})
 fireEvent.click(screen.getByText('Verify and continue'))
 await vi.waitFor(()=>expect(success).toHaveBeenCalledTimes(1))
 expect(verifyOtp).toHaveBeenCalledWith({email:'student@example.test',type:'email',token:'012345'})
})

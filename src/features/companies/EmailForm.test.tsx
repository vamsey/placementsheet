import { render, screen, fireEvent } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import EmailForm from './EmailForm'

const {signInWithOAuth,signUp,signInWithPassword,verifyOtp} = vi.hoisted(()=>({signInWithOAuth:vi.fn(),verifyOtp:vi.fn(),signUp:vi.fn(),signInWithPassword:vi.fn()}))
vi.mock('./emailAuth',()=>({authUrl:'',publishableKey:'',emailClient:async()=>({auth:{signInWithOAuth,signUp,signInWithPassword,verifyOtp}})}))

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

afterEach(()=>vi.unstubAllGlobals())
it('keeps the selected plan and company through Google OAuth',async()=>{
 vi.stubGlobal('fetch',vi.fn().mockResolvedValue({ok:true,json:async()=>({external:{google:true}})}))
 signInWithOAuth.mockResolvedValueOnce({error:null})
 const path='/checkout?plan=lifetime&pack=amazon'
 render(<EmailForm path={path} onSuccess={vi.fn()}/>)
 fireEvent.click(await screen.findByRole('button',{name:'Sign in with Google'}))
 await vi.waitFor(()=>expect(signInWithOAuth).toHaveBeenCalledWith({provider:'google',options:{redirectTo:location.origin+path}}))
})
it('keeps the email across recovery and hides passwords after changing modes',()=>{
 render(<EmailForm path="/sheet" onSuccess={vi.fn()}/>)
 fireEvent.change(screen.getByLabelText('Email'),{target:{value:'student@example.test'}})
 fireEvent.click(screen.getByRole('button',{name:'Show password'}))
 expect(screen.getByLabelText('Password')).toHaveAttribute('type','text')
 fireEvent.click(screen.getByText('Forgot password?'))
 expect(screen.getByLabelText('Email')).toHaveValue('student@example.test')
 fireEvent.click(screen.getByText('Back to sign in'))
 expect(screen.getByLabelText('Password')).toHaveAttribute('type','password')
})

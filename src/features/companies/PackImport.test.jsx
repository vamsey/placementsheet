import {it,expect,vi,afterEach} from 'vitest'
import {render,screen,fireEvent} from '@testing-library/react'
import {MemoryRouter,Routes,Route} from 'react-router'
import packs from '../../../server/catalogs.json'
import {mergePack} from './CompanyAccess'
import CompanyPage from './CompanyPage'
import {companyCatalog} from './companyCatalog'
import {authorize} from '../../../server/worker.js'

afterEach(()=>vi.unstubAllGlobals())
it('keeps every imported slug once, with matching public totals and stable IDs',()=>{
 const ids=new Map()
 expect(companyCatalog).toHaveLength(10)
 for(const company of companyCatalog){
  const {base,rows}=packs[company.id]
  const questions=mergePack(base,rows)
  expect(questions.length).toBe(company.questionCount)
  const links=new Set(questions.flatMap(q=>q.platformLinks.map(l=>l.url)))
  for(const row of rows){
   expect(links.has('https://leetcode.com/problems/'+row.slug+'/')).toBe(true)
   expect(ids.get(row.slug)??row.id).toBe(row.id)
   ids.set(row.slug,row.id)
  }
 }
})
it('changes scores and membership by snapshot and resets the filter',()=>{
 const company=companyCatalog.find(c=>c.id==='zomato')
 const questions=mergePack([],packs.zomato.rows)
 render(<MemoryRouter initialEntries={['/companies/zomato']}><Routes><Route path="/companies/:slug" element={<CompanyPage catalog={[{...company,questions}]}/>}/></Routes></MemoryRouter>)
 fireEvent.change(screen.getByLabelText('Time range'),{target:{value:'30d'}})
 expect(screen.getAllByRole('listitem')).toHaveLength(1)
 expect(screen.getByText('Freq. 100')).toBeVisible()
 fireEvent.click(screen.getByText('Reset filters'))
 expect(screen.getAllByRole('listitem')).toHaveLength(30)
})
it('only releases additional rows on successful pack authorization',async()=>{
 vi.stubGlobal('catalogs',packs)
 const request=new Request('https://example.org',{headers:{Authorization:'Bearer mock'}})
 for(const status of [403,200]){
  vi.stubGlobal('fetch',vi.fn().mockResolvedValueOnce(Response.json({id:'u',email_confirmed_at:true})).mockResolvedValueOnce(Response.json([],{status})))
  const result=await (await authorize(request,'razorpay')).json()
  expect(result.rows?.length??0).toBe(status===403?0:11)
 }
})

import {render,screen,fireEvent} from '@testing-library/react'
import {MemoryRouter} from 'react-router'
import {it,expect} from 'vitest'
import Dashboard from './Dashboard'
import {generalQuestionCatalog} from './companies/companyCatalog'
import {writeAttempt,writeBookmark} from './sheet/studyState'

it('shows the one-month launch total without enabling payment',()=>{
 render(<MemoryRouter><Dashboard checkout/></MemoryRouter>)
 expect(screen.getByText("Limited offer")).toBeTruthy()
 expect(screen.getByText('₹499').tagName).toBe('S')
 expect(screen.getByRole('button',{name:/Pay ₹9/})).toBeDisabled()
})
it('shows a due attempt, its note and bookmark',()=>{
 localStorage.clear()
 const q=generalQuestionCatalog[0]
 writeBookmark(q.id,true)
 writeAttempt(q.id,{id:'q',attemptedAt:'2020-01-01',timezone:'UTC',outcome:'retry',note:'Trace boundaries',reviewDate:'2020-01-02'})
 render(<MemoryRouter><Dashboard/></MemoryRouter>)
 expect(screen.getByText('Trace boundaries')).toBeVisible()
 fireEvent.click(screen.getByRole('button',{name:/Bookmarks/}))
 expect(screen.getByText(q.title)).toBeVisible()
})

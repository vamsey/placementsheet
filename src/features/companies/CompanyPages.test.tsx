import { beforeEach, describe, expect, it } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import type { CompanyCatalogEntry } from '../../domain/types'
import CompaniesPage from './CompaniesPage'
import CompanyPage from './CompanyPage'

const catalog: CompanyCatalogEntry[] = [{
 id: 'tcs', slug: 'tcs', name: 'TCS', description: 'Focused placement preparation for TCS candidates.',
 questionRefs: [],
 questions: [
  { id: 'q-1', title: 'Two Sum', topicId: 'arrays', topic: 'Arrays', difficulty: 'Easy', pattern: 'Hashing', platformLinks: [{ platform: 'leetcode', url: 'https://leetcode.com/problems/two-sum/' }], companies: [{ companyId: 'tcs', frequency: 'high', sourceNote: 'Candidate report, January 2026' }] },
  { id: 'q-2', title: 'Sliding Window Maximum', topicId: 'sliding-window', topic: 'Sliding Window', difficulty: 'Hard', pattern: 'Monotonic deque', platformLinks: [{ platform: 'leetcode', url: 'https://leetcode.com/problems/sliding-window-maximum/' }], companies: [{ companyId: 'tcs', frequency: 'low', sourceNote: 'Candidate report, February 2026' }] },
 ],
}]

beforeEach(() => localStorage.clear())

describe('company pages', () => {
 it('lists available company preparation pages with shareable links', () => {
  render(<MemoryRouter><CompaniesPage catalog={catalog} /></MemoryRouter>)
  expect(screen.getByRole('heading', { level: 1, name: 'Company-wise DSA preparation' })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: /Explore TCS/i })).toHaveAttribute('href', '/companies/tcs')
  expect(screen.getByText(/Limited offer: one month of Premium for ₹9/i)).toBeInTheDocument()
 })

 it('opens a Premium pack and saves completion without a checkout', () => {
  render(<MemoryRouter initialEntries={['/companies/tcs']}><Routes><Route path="/companies/:slug" element={<CompanyPage catalog={catalog} />} /></Routes></MemoryRouter>)
  expect(screen.getByText(/Premium active/)).toBeVisible()
  expect(screen.getByText('Easy', {selector:'span'})).toHaveClass('sheet-difficulty','easy')
  const link = screen.getByRole('link', {name:'LeetCode: Two Sum'})
  expect(link.querySelector('img')).toHaveAttribute('src','/platforms/leetcode.png')
  expect(link.textContent).toBe('')
  expect(screen.getByRole('searchbox')).toBeVisible()
  fireEvent.click(screen.getByRole('checkbox', { name: 'Mark Two Sum complete' }))
  expect(screen.getByRole('progressbar', { name: 'TCS question progress' })).toHaveAttribute('value', '1')
 })

 it('shows progress from existing completion data and filters by every requested dimension', () => {
  localStorage.setItem('loopwise-sheet-v1', JSON.stringify(['q-1']))
  render(<MemoryRouter initialEntries={['/companies/tcs']}><Routes><Route path="/companies/:slug" element={<CompanyPage catalog={catalog} />} /></Routes></MemoryRouter>)
  expect(screen.getByRole('heading', { level: 1, name: 'TCS DSA questions' })).toBeInTheDocument()
  expect(screen.getByText(/Curated by PlacementSheet/i)).toBeInTheDocument()
  expect(screen.getByRole('progressbar', { name: 'TCS question progress' })).toHaveAttribute('value', '1')
  expect(screen.getByText('1 of 2 complete')).toBeInTheDocument()

  const filters = within(screen.getByRole('region', { name: 'Filter TCS questions' }))
  fireEvent.change(filters.getByRole('searchbox'), { target: { value: 'monotonic' } })
  expect(screen.getByText('Sliding Window Maximum')).toBeVisible()
  expect(screen.queryByText('Two Sum')).not.toBeInTheDocument()
  fireEvent.click(filters.getByRole('button', { name: 'Reset filters' }))
  fireEvent.change(filters.getByLabelText('Topic'), { target: { value: 'Sliding Window' } })
  expect(screen.getByText('Sliding Window Maximum')).toBeVisible()
  expect(screen.queryByText('Two Sum')).not.toBeInTheDocument()
  fireEvent.change(filters.getByLabelText('Topic'), { target: { value: '' } })
  fireEvent.change(filters.getByLabelText('Difficulty'), { target: { value: 'Easy' } })
  expect(screen.getByText('Two Sum')).toBeVisible()
  fireEvent.change(filters.getByLabelText('Difficulty'), { target: { value: '' } })
  fireEvent.change(filters.getByLabelText('Order'), { target: { value: 'title' } })
  expect(screen.getAllByRole('heading', { level: 3 })[0]).toHaveTextContent('Sliding Window Maximum')
  fireEvent.change(filters.getByLabelText('Status'), { target: { value: 'complete' } })
  expect(screen.getByText('Two Sum')).toBeVisible()
  expect(screen.queryByText('Sliding Window Maximum')).not.toBeInTheDocument()
 })

 it('renders a useful not-found state for an unknown company slug', () => {
  render(<MemoryRouter initialEntries={['/companies/unknown']}><Routes><Route path="/companies/:slug" element={<CompanyPage catalog={catalog} />} /></Routes></MemoryRouter>)
  expect(screen.getByRole('heading', { name: 'Company page not found' })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Browse all companies' })).toHaveAttribute('href', '/companies')
 })
})

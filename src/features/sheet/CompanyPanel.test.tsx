import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import CompanyPanel from './CompanyPanel'
import { companyCollections } from './companies'

describe('Company collection panel', () => {
 it('links an uploaded collection to its company page with the catalog count', () => {
  render(<CompanyPanel collections={[{ id: 'tcs', name: 'TCS', questionIds: ['one', 'two'], href: '/companies/tcs' }]} />)
  expect(screen.getByRole('link', { name: 'TCS 2 questions' })).toHaveAttribute('href', '/companies/tcs')
  expect(screen.getByRole('status')).toHaveTextContent(/Limited offer: Premium at ₹9/)
 })

 it('shows actual question counts and an honest pending state before data is supplied', () => {
  render(<CompanyPanel collections={companyCollections} />)
  const panel = within(screen.getByRole('complementary', { name: 'Company collections' }))
  expect(panel.getByRole('heading', { name: 'Company prep' })).toBeInTheDocument()
  expect(panel.getAllByText('0')).toHaveLength(companyCollections.length)
  expect(panel.getByRole('button', { name: 'TCS 0 questions' }).querySelector('img')).toHaveAttribute('src', '/company-logos/tcs.png')
  expect(panel.getByRole('status')).toHaveTextContent('Company collections are coming soon.')
  fireEvent.click(panel.getByRole('button', { name: 'TCS 0 questions' }))
  expect(panel.getByRole('status')).toHaveTextContent('TCS questions are coming soon.')
  expect(panel.getByRole('button', { name: 'TCS 0 questions' })).toHaveAttribute('aria-pressed', 'true')
  fireEvent.change(panel.getByRole('searchbox', { name: 'Search companies' }), { target: { value: 'infosys' } })
  expect(panel.queryByRole('button', { name: 'TCS 0 questions' })).not.toBeInTheDocument()
  expect(panel.getByRole('button', { name: 'Infosys 0 questions' })).toBeVisible()
 })
 it('derives each displayed count from its supplied question collection', () => {
  render(<CompanyPanel collections={[{id:'test',name:'Example company',questionIds:['one','two']}]} />)
  const button = screen.getByRole('button', { name: 'Example company 2 questions' })
  expect(within(button).getByText('2')).toBeInTheDocument()
  fireEvent.click(button)
  expect(screen.getByRole('status')).toHaveTextContent('Example company · 2 questions available.')
 })
})

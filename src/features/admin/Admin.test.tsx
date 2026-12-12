import { beforeEach, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import Admin from './Admin'
import { readQuestions } from './questions'

beforeEach(() => localStorage.clear())
it('validates, publishes and reopens a saved question with its company details', () => {
 const view = render(<Admin />)
 fireEvent.click(screen.getByRole('button', { name: 'Add question' }))
 fireEvent.click(screen.getByRole('button', { name: 'Publish question' }))
 expect(screen.getByText('Enter a question title.')).toBeVisible()
 fireEvent.change(screen.getByLabelText('Question title *'), { target: { value: 'Fresh array exercise' } })
 fireEvent.change(screen.getByLabelText('LeetCode link'), { target: { value: 'https://leetcode.com/problems/fresh-array-exercise/' } })
 fireEvent.change(screen.getByLabelText('Topic *'), { target: { value: 'arrays' } })
 fireEvent.change(screen.getByLabelText('Subtopic *'), { target: { value: 'arrays-1' } })
 fireEvent.change(screen.getByLabelText('Difficulty *'), { target: { value: 'Medium' } })
 fireEvent.change(screen.getByLabelText('Companies'), { target: { value: 'Google, Amazon' } })
 fireEvent.click(screen.getByRole('button', { name: 'Publish question' }))
 expect(screen.getByRole('status')).toHaveTextContent('Question published')
 fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'Fresh array exercise' } })
 fireEvent.click(screen.getByRole('button', { name: 'Edit Fresh array exercise' }))
 expect(screen.getByLabelText('Companies')).toHaveValue('Google, Amazon')
 view.unmount()
 expect(readQuestions()[0]).toMatchObject({ title: 'Fresh array exercise', companies: ['Google', 'Amazon'], status: 'published' })
}, 15000)


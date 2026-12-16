import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, within, fireEvent } from '@testing-library/react'
import Sheet from './Sheet'
import { blankQuestion, saveQuestion } from '../admin/questions'
import { curriculum, isAzSheetTopic } from './curriculum'
import { localDateKey, readCompletions } from './completionDates'

const sheetTopics = curriculum.filter(isAzSheetTopic)
const sheetCount = sheetTopics.reduce((total, topic) => total + topic.groups.reduce((count, group) => count + group.items.length, 0), 0)

beforeEach(() => { localStorage.clear(); vi.restoreAllMocks() })

function renderBasics() {
 const view = render(<Sheet />)
 fireEvent.click(screen.getByText('Foundations', { exact: true }))
 fireEvent.click(screen.getByText('Basic Maths', { exact: true }))
 return view
}

// Full-catalog DOM fixtures need a 10s budget on this runner; browser checks retain 8s.
vi.setConfig({ testTimeout: 10000 })

describe('Imported DSA sheet', () => {
 it('omits Maths & Geometry from the sheet and topic filter while keeping Basic Maths', () => {
  renderBasics()
  expect(screen.queryByRole('option', { name: /Maths & Geometry/ })).not.toBeInTheDocument()
  expect(screen.queryByText('Maths & Geometry')).not.toBeInTheDocument()
  expect(screen.getByText('Basic Maths')).toBeVisible()
 })

 it('dates new checkmarks, preserves them after reload, and removes them when unchecked', () => {
  localStorage.setItem('loopwise-sheet-v1', JSON.stringify(['w1d0i0']))
  const calendar = () => within(screen.getByRole('region', { name: 'Practice calendar' }).querySelector('.sheet-calendar-count')!)
  const completion = () => screen.getByRole('checkbox', { name: 'Mark Reverse a number complete' })
  const view = renderBasics()
  expect(calendar().getByText('0 problems completed')).toBeVisible()
  fireEvent.click(completion())
  expect(calendar().getByText('1 problem completed')).toBeVisible()
  view.unmount()
  renderBasics()
  expect(calendar().getByText('1 problem completed')).toBeVisible()
  fireEvent.click(completion())
  expect(calendar().getByText('0 problems completed')).toBeVisible()
  expect(screen.getByText(`1 of ${sheetCount} questions complete`)).toBeVisible()
 })

 it('searches question titles and reviewed metadata from the primary filter surface', () => {
  render(<Sheet />)
  const search = screen.getByRole('searchbox', { name: 'Search questions' })
  fireEvent.change(search, { target: { value: 'palindrome' } })
  expect(screen.getByText('Check palindrome')).toBeVisible()
  expect(screen.queryByText('Count digits')).not.toBeInTheDocument()
  const resultStatus = screen.getAllByRole('status').find(element => element.textContent?.startsWith('Showing'))!
  expect(resultStatus).toHaveTextContent(new RegExp("^Showing \\d+ of " + sheetCount + " questions$"))
  expect(resultStatus).not.toHaveTextContent(`Showing ${sheetCount}`)
 })

 it('shows the bordered YouTube icon with a link when a video is supplied', () => {
  const arrays = curriculum.find(topic => topic.id === 'arrays')!
  saveQuestion({
   ...blankQuestion(),
   title: 'Video walkthrough problem',
   topicId: arrays.id,
   groupId: arrays.groups[0].id,
   difficulty: 'Easy',
   leetcode: 'https://leetcode.com/problems/video-walkthrough-problem/',
   gfg: 'https://www.geeksforgeeks.org/problems/video-walkthrough-problem/1',
   youtube: 'https://youtu.be/abc123XYZ_0',
   status: 'published',
  })
  render(<Sheet />)
  fireEvent.change(screen.getByRole('searchbox', { name: 'Search questions' }), { target: { value: 'Video walkthrough' } })
  const row = screen.getByText('Video walkthrough problem').closest('li')!
  const actions = within(row).getByRole('group', { name: 'Resources and actions for Video walkthrough problem' })
  expect(within(actions).getByText('Easy')).toBeInTheDocument()
  expect(within(actions).getByRole('link', { name: /LeetCode/i })).toHaveAttribute('href', 'https://leetcode.com/problems/video-walkthrough-problem/')
  const gfg = within(actions).getByRole('link', { name: /GeeksforGeeks/i })
  expect(gfg).toHaveAttribute('href', 'https://www.geeksforgeeks.org/problems/video-walkthrough-problem/1')
  expect(gfg.querySelector('img')).toHaveAttribute('src', '/platforms/geeksforgeeks.svg')
  const youtube = within(actions).getByRole('link', { name: /YouTube/i })
  expect(youtube).toBeVisible()
  expect(youtube.querySelector('img')).toHaveAttribute('src', '/platforms/youtube.svg')
  expect(youtube).toHaveAttribute('href', 'https://youtu.be/abc123XYZ_0')

  fireEvent.change(screen.getByRole('searchbox', { name: 'Search questions' }), { target: { value: 'Count digits' } })
  const noVideoRow = screen.getByText('Count digits').closest('li')!
  const upcoming = within(noVideoRow).getByRole('button', { name: 'YouTube resource coming soon' })
  fireEvent.click(upcoming)
  expect(within(upcoming).getByRole('tooltip')).toHaveTextContent('Coming soon')
  fireEvent.keyDown(upcoming,{key:'Escape'})
  expect(within(upcoming).queryByRole('tooltip')).toBeNull()
  expect(within(noVideoRow).queryByRole('link', { name: /YouTube/i })).not.toBeInTheDocument()
 })

 it('bookmarks a question, persists it, and filters to saved questions', () => {
  const view = renderBasics()
  let row = within(screen.getByText('Count digits').closest('li')!)
  fireEvent.click(row.getByRole('button', { name: 'Bookmark Count digits' }))
  expect(row.getByRole('button', { name: 'Remove Count digits bookmark' })).toHaveAttribute('aria-pressed', 'true')
  view.unmount()
  renderBasics()
  row = within(screen.getByText('Count digits').closest('li')!)
  expect(row.getByRole('button', { name: 'Remove Count digits bookmark' })).toHaveAttribute('aria-pressed', 'true')
  fireEvent.change(within(document.querySelector('.sheet-tools')!).getByLabelText('Study status'), { target: { value: 'bookmarked' } })
  expect(screen.getByText('Count digits')).toBeVisible()
  expect(screen.queryByText('Reverse a number')).not.toBeInTheDocument()
 })

 it('records a helped attempt and note without claiming an independent solve', () => {
  renderBasics()
  let row = within(screen.getByText('Count digits').closest('li')!)
  fireEvent.click(row.getByRole('button', { name: 'Log attempt for Count digits' }))
  let dialog = within(screen.getByRole('dialog'))
  fireEvent.click(dialog.getByRole('button', { name: 'Solved with hints' }))
  fireEvent.change(dialog.getByLabelText('Mistake note'), { target: { value: 'Forgot the digit loop invariant' } })
  fireEvent.change(dialog.getByLabelText('Review date'), { target: { value: '2026-01-01' } })
  fireEvent.click(dialog.getByRole('button', { name: 'Save attempt' }))
  expect(screen.getByText(`0 of ${sheetCount} questions complete`)).toBeInTheDocument()
  expect(document.querySelector('.sheet-attempt-status')).toHaveTextContent('Needs work')
  fireEvent.change(within(document.querySelector('.sheet-tools')!).getByLabelText('Study status'), { target: { value: 'needs-work' } })
  expect(screen.getByText('Count digits')).toBeVisible()
  expect(screen.queryByText('Check palindrome')).not.toBeInTheDocument()
  row = within(screen.getByText('Count digits').closest('li')!)
  fireEvent.click(row.getByRole('button', { name: 'Log attempt for Count digits' }))
  dialog = within(screen.getByRole('dialog'))
  expect(dialog.getByLabelText('Mistake note')).toHaveValue('Forgot the digit loop invariant')
  expect(dialog.getByLabelText('Review date')).toHaveValue('2026-01-01')
 })

 it('marks an independently solved attempt complete and keeps it after remount', () => {
  const view = renderBasics()
  const row = within(screen.getByText('Count digits').closest('li')!)
  fireEvent.click(row.getByRole('button', { name: 'Log attempt for Count digits' }))
  const dialog = within(screen.getByRole('dialog'))
  fireEvent.click(dialog.getByRole('button', { name: 'Solved independently' }))
  fireEvent.click(dialog.getByRole('button', { name: 'Save attempt' }))
  expect(screen.getByLabelText('Mark Count digits complete')).toBeChecked()
  expect(screen.getByText(`1 of ${sheetCount} questions complete`)).toBeInTheDocument()
  view.unmount()
  renderBasics()
  expect(screen.getByText('Solved independently')).toBeInTheDocument()
 })

 it('warns instead of falsely saving study actions when browser storage fails', () => {
  renderBasics()
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('blocked') })
  const row = within(screen.getByText('Count digits').closest('li')!)
  fireEvent.click(row.getByRole('button', { name: 'Bookmark Count digits' }))
  expect(screen.getByRole('alert')).toHaveTextContent(/could not save your study data/i)
 })

 it('preserves every entry and uses platform logos and preserves practice destinations', () => {
  renderBasics()
  expect(screen.getByText(`${sheetCount} questions · 22 topics`)).toBeInTheDocument()
  expect(screen.queryByText(/\bDay\s+\d|\bWeek\s+\d|Consolidation|Revision Protocol/i)).not.toBeInTheDocument()
  const digits = screen.getByText('Count digits').closest('li')!
  const gfg = within(digits).getByRole('link', { name: /GeeksforGeeks/i })
  expect(gfg).toHaveAttribute('href', expect.stringContaining('duckduckgo.com'))
  expect(gfg.querySelector('img')).toHaveAttribute('src', '/platforms/geeksforgeeks.svg')
  const palindrome = screen.getByText('Check palindrome').closest('li')!
  const lc = within(palindrome).getByRole('link', { name: /LeetCode/i })
  expect(lc).toHaveAttribute('href', 'https://leetcode.com/problems/palindrome-number/')
  expect(lc.querySelector('img')).toHaveAttribute('src', '/platforms/leetcode.png')
  expect(screen.queryByRole('complementary', { name: 'Source data notes' })).not.toBeInTheDocument()
 })

 it('opens the chosen topic, then resets search and the collection', () => {
  render(<Sheet />)
  const filters = within(document.querySelector('.sheet-tools')!)
  fireEvent.change(filters.getByRole('searchbox'), { target: { value: 'palindrome' } })
  fireEvent.change(filters.getByLabelText('Topic section'), { target: { value: 'beginner' } })
  expect(screen.getByText('Check palindrome')).toBeVisible()
  expect(screen.queryByText('2Sum')).not.toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Reset filters' }))
  expect(filters.getByRole('searchbox')).toHaveValue('')
  expect(screen.queryByText('Count digits')).not.toBeInTheDocument()
  expect(screen.getByText('Foundations', { exact: true }).closest('details')).not.toHaveAttribute('open')
 })

 it('filters GFG search destinations without including LeetCode rows', () => {
  render(<Sheet />)
  const filters = within(document.querySelector('.sheet-tools')!)
  fireEvent.change(filters.getByLabelText('Platform'), { target: { value: 'gfg' } })
  expect(screen.queryByText('Check palindrome')).not.toBeInTheDocument()
  expect(screen.getByText('Count digits')).toBeInTheDocument()
 })

 it('retains local completion after remount and hides completed entries on request', () => {
  const view = renderBasics()
  fireEvent.click(screen.getByLabelText('Mark Count digits complete', { exact: true }))
  expect(screen.getByText(`1 of ${sheetCount} questions complete`)).toBeInTheDocument()
  view.unmount()
  renderBasics()
  expect(screen.getByLabelText('Mark Count digits complete', { exact: true })).toBeChecked()
  fireEvent.click(screen.getByLabelText('Hide completed', { exact: true }))
  expect(screen.queryByText('Count digits')).not.toBeInTheDocument()
 })

 it('keeps old question progress while ignoring and retaining stored study-task records', () => {
  localStorage.setItem('loopwise-sheet-v1', JSON.stringify(['w1d0i0', 'w1d6i0']))
  renderBasics()
  expect(screen.getByText(`1 of ${sheetCount} questions complete`)).toBeInTheDocument()
  expect(screen.getByLabelText('Mark Count digits complete', { exact: true })).toBeChecked()
  fireEvent.click(screen.getByLabelText('Mark Reverse a number complete', { exact: true }))
  expect(Object.fromEntries(readCompletions())).toEqual({ w1d0i0: null, w1d6i0: null, w1d0i1: localDateKey() })
  expect(screen.queryByText(/study tasks complete/i)).not.toBeInTheDocument()
 })

 it('recovers from malformed storage and warns when completion cannot be saved', () => {
  localStorage.setItem('loopwise-sheet-v1', '{bad json')
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('Storage blocked') })
  renderBasics()
  fireEvent.click(screen.getByLabelText('Mark Count digits complete', { exact: true }))
  expect(screen.getByRole('alert')).toHaveTextContent(/could not save/i)
  expect(screen.getByLabelText('Mark Count digits complete', { exact: true })).toBeChecked()
 })

 it('updates topic and subtopic bars from individual question ticks without bulk controls', () => {
  const view = renderBasics()
  const foundations = within(view.container.querySelector('.sheet-section')!)
  expect(screen.queryByText('Complete subtopic')).not.toBeInTheDocument()
  const topic = foundations.getByRole('progressbar', { name: 'Foundations question progress' })
  const sub = screen.getByRole('progressbar', { name: 'Foundations: Basic Maths question progress' })
  expect(topic).toHaveAttribute('max', '19')
  expect(sub).toHaveAttribute('max', '7')
  fireEvent.click(foundations.getByLabelText('Mark Count digits complete', { exact: true }))
  expect(topic).toHaveAttribute('value', '1')
  expect(sub).toHaveAttribute('value', '1')
  fireEvent.change(within(document.querySelector('.sheet-tools')!).getByLabelText('Topic section'), { target: { value: 'beginner' } })
  expect(topic).toHaveAttribute('max', '19')
  expect(sub).toHaveAttribute('max', '7')
  fireEvent.click(screen.getByLabelText('Mark Count digits complete', { exact: true }))
  expect(topic).toHaveAttribute('value', '0')
  expect(sub).toHaveAttribute('value', '0')
 })

 it('filters verified difficulty and resets the selection', () => {
  const view = render(<Sheet />)
  const filters = within(view.container.querySelector('.sheet-tools')!)
  fireEvent.change(filters.getByLabelText('Difficulty'), { target: { value: 'Hard' } })
  expect(screen.getByText(`Showing 61 of ${sheetCount} questions`)).toBeInTheDocument()
  expect(screen.queryByText('Count digits')).not.toBeInTheDocument()
  fireEvent.click(filters.getByText('Reset filters'))
  expect(filters.getByLabelText('Difficulty')).toHaveValue('')
  expect(screen.getByText(`Showing ${sheetCount} of ${sheetCount} questions`)).toBeInTheDocument()
 }, 30000) // Restoring all interactive rows is intentionally slower in jsdom.

 it('saves newly added questions with the same persistence as original questions', () => {
  const view = render(<Sheet />)
  fireEvent.change(within(document.querySelector('.sheet-tools')!).getByLabelText('Topic section'), { target: { value: 'hashing' } })
  fireEvent.click(screen.getByLabelText('Mark Contains Duplicate complete', { exact: true }))
  view.unmount()
  render(<Sheet />)
  fireEvent.change(within(document.querySelector('.sheet-tools')!).getByLabelText('Topic section'), { target: { value: 'hashing' } })
  expect(screen.getByLabelText('Mark Contains Duplicate complete', { exact: true })).toBeChecked()
 })
})





import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect } from 'vitest'
import App from './App'

describe('Landing page',()=>{
 it('explains DSA practice with an honest working preview on the first screen',()=>{
  render(<App/>)
  expect(screen.getByRole('heading',{level:1,name:/your DSA prep. finally, in sync/i})).toBeInTheDocument()
  expect(screen.getAllByRole('link',{name:/start learning/i})[0]).toHaveAttribute('href','/sheet')
  expect(screen.getByText(/curated DSA sheet, focused company paths/i)).toBeInTheDocument()
 })
 it('narrows the original sample catalog and recovers from an empty search',async()=>{
  const user=userEvent.setup(); render(<App/>);
  const practice=within(screen.getByRole('region',{name:/a clearer path through DSA/i}));
  await user.type(practice.getByRole('searchbox',{name:/search questions/i}),'window');
  expect(practice.getByText('Longest unique window')).toBeVisible();
  expect(practice.queryByText('Pair sum')).not.toBeInTheDocument();
  await user.clear(practice.getByRole('searchbox',{name:/search questions/i}));
  await user.selectOptions(practice.getByLabelText('Topic'),'Arrays');
  expect(practice.getByText('Pair sum')).toBeVisible();
  expect(practice.queryByText('Longest unique window')).not.toBeInTheDocument();
  await user.type(practice.getByRole('searchbox',{name:/search questions/i}),'zzzz');
  expect(practice.getByText(/no questions match/i)).toBeVisible();
  await user.click(practice.getByRole('button',{name:/reset filters/i}));
  expect(practice.getByText('Longest unique window')).toBeVisible();
 })
 it('shows explicitly illustrative company routes and filters the preview',async()=>{
  const user=userEvent.setup(); render(<App/>);
  const companies=within(screen.getByRole('region',{name:/a direction, not a guess/i}));
  await user.click(companies.getByRole('button',{name:'Amazon'}));
  const practice=within(screen.getByRole('region',{name:/a clearer path through DSA/i}));
  expect(practice.getByLabelText('Company route')).toHaveValue('Amazon');
  expect(practice.getByText('Pair sum')).toBeVisible();
  expect(practice.queryByText('Longest unique window')).not.toBeInTheDocument();
  expect(companies.getByText(/not verified interview history/i)).toBeVisible();
 })
 it('adapts the sample daily queue to a real time budget',async()=>{
  const user=userEvent.setup(); render(<App/>);
  const workflow=within(screen.getByRole('region',{name:/fit prep into your day/i}));
  await user.click(workflow.getByRole('button',{name:'15 min'}));
  const progress=workflow.getByRole('progressbar');
  expect(progress).toHaveAttribute('aria-valuemax','15');
  expect(Number(progress.getAttribute('aria-valuenow'))).toBeLessThanOrEqual(15);
  await user.click(workflow.getByRole('button',{name:'60 min'}));
  expect(progress).toHaveAttribute('aria-valuemax','60');
  expect(Number(progress.getAttribute('aria-valuenow'))).toBeGreaterThan(15);
 })
 it('records a self-reported attempt and keeps its note only in this tab',async()=>{
  const user=userEvent.setup(); render(<App/>);
  const practice=within(screen.getByRole('region',{name:/a clearer path through DSA/i}));
  await user.click(practice.getByRole('button',{name:/record attempt for pair sum/i}));
  const dialog=within(screen.getByRole('dialog',{name:'Pair sum'}));
  await user.click(dialog.getByRole('button',{name:'Solved with hints'}));
  await user.type(dialog.getByLabelText('Mistake note'),'Store each value before the next lookup.');
  expect(dialog.getByText(/in about 3 days/i)).toBeInTheDocument();
  await user.click(dialog.getByRole('button',{name:'Save demo attempt'}));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  const edit=practice.getByRole('button',{name:/edit attempt for pair sum/i});
  expect(edit).toHaveAttribute('aria-pressed','true');
  await user.click(edit);
  expect(screen.getByLabelText('Mistake note')).toHaveValue('Store each value before the next lookup.');
 })
 it('presents one proposed paid plan without pretending checkout is live',async()=>{
  const user=userEvent.setup(); render(<App/>);
  expect(screen.getByRole('heading',{name:/serious prep. small price/i})).toBeInTheDocument();
  expect(screen.getByRole('heading',{name:'Missed-day rescheduling'})).toBeInTheDocument();
  expect(screen.getByRole('heading',{name:'Weekly preparation summaries'})).toBeInTheDocument();
  await user.click(screen.getByRole('button',{name:'View membership details'}));
  const membership=within(screen.getByRole('dialog',{name:'The planned founding plan'}));
  expect(membership.getByText(/payments are not open/i)).toBeInTheDocument();
  await user.click(membership.getByRole('button',{name:'Close dialog'}));
  await user.click(screen.getByRole('button',{name:'Are the company tags verified?'}));
  expect(screen.getByText(/company-question claims must be sourced/i)).toBeVisible();
 })
 it('opens and closes mobile navigation with Escape',async()=>{
  const user=userEvent.setup(); render(<App/>);
  const toggle=screen.getByRole('button',{name:'Open menu'});
  expect(toggle).toHaveAttribute('aria-expanded','false');
  await user.click(toggle);
  expect(screen.getByRole('button',{name:'Close menu'})).toHaveAttribute('aria-expanded','true');
  await user.keyboard('{Escape}');
  expect(screen.getByRole('button',{name:'Open menu'})).toHaveAttribute('aria-expanded','false');
 })
})

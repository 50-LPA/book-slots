import { act, fireEvent, render, screen } from '@testing-library/react'
import NaukriFill from './NaukriFill.jsx'
import { adminGetNaukriLogin, adminSetNaukriLogin } from '../firebase/firebase'

jest.mock('./toast.jsx', () => ({ toast: jest.fn() }))
jest.mock('../firebase/firebase', () => ({ adminGetNaukriLogin: jest.fn(), adminSetNaukriLogin: jest.fn() }))
beforeEach(() => {
  adminGetNaukriLogin.mockResolvedValue({ data: { user: '', pass: '' } })
  adminSetNaukriLogin.mockReset().mockResolvedValue({ data: { ok: true } })
})
const candidate = { id: 'c1', name: 'Test Person', phone: '9000000000', visitDates: ['01-JAN-2026'], reference: 'R', parentsNo: '9000000001', parentsRel: 'Father', spouseNo: '9000000002', spouseRel: 'Sister', tech: ['Python'],
  passOut: '2020-05', expYears: '1', ctc: '300000', companies: [{ name: 'X', from: '2025-01', present: true }], signature: 'data:' }
const resume = { name: 'Test Person', email: 'a@b.co', phone: '9000000000', designation: 'Tester', location: 'Pune', dob: '4th Oct 2000', languages: 'Hindi', summary: ['a', 'b', 'c', 'd', 'e', 'f'],
  skills: [{ cat: 'A', items: 'SQL' }], experience: [{ company: 'X', role: 'Dev', start: 'Jan 2025', end: 'Present', bullets: 'Did x' }], projects: [],
  education: [{ degree: 'BCA', institute: 'U', year: 'May 2020', score: '70%' }] }
const NAUKRI = 'https://www.naukri.com'
const say = (type, source, origin = NAUKRI) => act(async () => {
  const e = new MessageEvent('message', { origin, data: { type: 'naukri-fill:' + type } })
  Object.defineProperty(e, 'source', { value: source })
  window.dispatchEvent(e)
})
const button = () => screen.getByRole('button', { name: 'Fill Naukri' })

test('fills from the resume on screen; later changes go to the same tab without reopening it', async () => {
  const naukri = { postMessage: jest.fn(), focus: jest.fn(), closed: false }
  const open = jest.spyOn(window, 'open').mockReturnValue(naukri)
  const save = jest.fn()
  const view = render(<NaukriFill candidate={candidate} resume={resume} dirty={false} save={save} />)
  await act(async () => {})
  expect(screen.getByLabelText('Naukri ID')).toHaveValue('a@b.co')
  expect(button()).toBeDisabled()
  const box = screen.getByPlaceholderText('Enter Naukri password')
  fireEvent.change(box, { target: { value: 'secret' } })
  expect(box).toHaveAttribute('type', 'password')
  fireEvent.click(screen.getByRole('button', { name: 'Show password' }))
  expect(box).toHaveAttribute('type', 'text')
  fireEvent.click(screen.getByRole('button', { name: /^Sections \(11\/11\)/ }))
  fireEvent.click(screen.getByLabelText('Languages'))
  expect(screen.getByRole('button', { name: /^Sections \(10\/11\)/ })).toBeInTheDocument()

  await act(async () => { fireEvent.click(button()) })
  expect(open).toHaveBeenCalledWith('https://www.naukri.com/mnjuser/profile', 'naukri-autofill')
  expect(adminSetNaukriLogin).toHaveBeenCalledWith({ id: 'c1', user: 'a@b.co', pass: 'secret' }) // filling stores a new login
  expect(box).toHaveAttribute('type', 'password') // hidden again
  await say('ready', naukri, 'https://evil.example')
  await say('ready', { postMessage: () => { throw new Error('wrong tab answered') } })
  expect(naukri.postMessage).not.toHaveBeenCalled()
  await say('ready', naukri)
  const [data, target] = naukri.postMessage.mock.calls[0]
  expect(target).toBe(NAUKRI)
  expect(data).toMatchObject({ mobile: '9000000000', auth: { user: 'a@b.co', pass: 'secret' } })
  expect(data.sections.map((s) => s.key)).toContain('resumeHeadline')
  expect(data.sections.map((s) => s.key)).not.toContain('languages')
  await say('accepted', naukri)
  expect(save).not.toHaveBeenCalled()

  view.rerender(<NaukriFill candidate={candidate} resume={{ ...resume, designation: 'Lead Tester' }} dirty save={save} />)
  await act(async () => { fireEvent.click(button()) })
  await say('accepted', naukri)
  const again = naukri.postMessage.mock.calls[1][0]
  expect(JSON.stringify(again.sections)).toContain('Lead Tester')
  expect(save).toHaveBeenCalledTimes(1) // the edited resume is saved too
  expect(open).toHaveBeenCalledTimes(1)
})

test('stays disabled and names what is missing until profile and resume are complete', async () => {
  const onShow = jest.fn()
  const view = render(<NaukriFill candidate={{ ...candidate, signature: '' }} resume={{ ...resume, location: '' }} dirty={false} save={jest.fn()} onShow={onShow} />)
  await act(async () => {})
  fireEvent.change(screen.getByPlaceholderText('Enter Naukri password'), { target: { value: 'secret' } })
  expect(button()).toBeDisabled()
  expect(screen.getByRole('status')).toHaveTextContent('2 missing')
  fireEvent.click(screen.getByRole('button', { name: 'Current location →' }))
  expect(onShow).toHaveBeenCalledWith('personal')
  fireEvent.click(screen.getByRole('button', { name: 'Signature →' }))
  expect(window.location.hash).toBe('#/c/c1/at/signature')
  view.rerender(<NaukriFill candidate={candidate} resume={resume} dirty={false} save={jest.fn()} />)
  expect(button()).toBeEnabled()
  expect(screen.queryByRole('status')).toBeNull()
})

test('shows the stored login, saves a changed one, also with the resume', async () => {
  adminGetNaukriLogin.mockResolvedValue({ data: { user: 'me@naukri', pass: 'old' } })
  const saveRef = { current: null }
  render(<NaukriFill candidate={candidate} resume={resume} dirty={false} save={jest.fn()} saveRef={saveRef} />)
  await act(async () => {})
  expect(screen.getByLabelText('Naukri ID')).toHaveValue('me@naukri')
  expect(screen.getByLabelText('Naukri password')).toHaveValue('old')
  expect(button()).toBeEnabled()
  expect(screen.queryByRole('button', { name: 'Save login' })).toBeNull()
  await act(async () => { await saveRef.current() })
  expect(adminSetNaukriLogin).not.toHaveBeenCalled() // nothing changed
  fireEvent.change(screen.getByLabelText('Naukri password'), { target: { value: 'new' } })
  expect(screen.getByRole('button', { name: 'Save login' })).toBeInTheDocument()
  await act(async () => { await saveRef.current() })
  expect(adminSetNaukriLogin).toHaveBeenCalledWith({ id: 'c1', user: 'me@naukri', pass: 'new' })
  expect(screen.queryByRole('button', { name: 'Save login' })).toBeNull()
})

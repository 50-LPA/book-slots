import { act, fireEvent, render, screen } from '@testing-library/react'
import NaukriFill from './NaukriFill.jsx'
import { getResume } from './data.js'

jest.mock('./data.js', () => ({ cached: () => undefined, getResume: jest.fn() }))
jest.mock('./toast.jsx', () => ({ toast: jest.fn() }))
const record = { name: 'Test Person', phone: '9000000000', tech: [], hasResume: true }

test('needs a saved resume before it can start', () => {
  render(<NaukriFill id="1" record={{ ...record, hasResume: false }} />)
  expect(screen.getByRole('button', { name: 'Prepare autofill' })).toBeDisabled()
  expect(screen.getByText(/save this candidate's resume first/)).toBeInTheDocument()
})

test('opens one named tab after agreement and answers only that Naukri tab', async () => {
  getResume.mockResolvedValue({ email: 'a@b.co', designation: 'Tester', skills: [], languages: 'Hindi' })
  const naukri = { postMessage: jest.fn() }
  const open = jest.spyOn(window, 'open').mockReturnValue(naukri)
  render(<NaukriFill id="1" record={record} />)
  await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Prepare autofill' })) })
  expect(screen.getByRole('button', { name: 'Open Naukri' })).toBeDisabled()
  fireEvent.click(screen.getByLabelText(/confirmed these details are true/))
  fireEvent.click(screen.getByLabelText('Languages'))
  fireEvent.click(screen.getByRole('button', { name: 'Open Naukri' }))
  expect(open).toHaveBeenCalledWith('https://www.naukri.com/mnjuser/profile', 'naukri-autofill')
  const ask = (origin, source) => { const e = new MessageEvent('message', { origin, data: { type: 'naukri-fill:ready' } }); Object.defineProperty(e, 'source', { value: source }); window.dispatchEvent(e) }
  ask('https://evil.example', naukri)
  ask('https://www.naukri.com', { postMessage: () => { throw new Error('wrong tab answered') } })
  expect(naukri.postMessage).not.toHaveBeenCalled()
  ask('https://www.naukri.com', naukri)
  const [data, target] = naukri.postMessage.mock.calls[0]
  expect(target).toBe('https://www.naukri.com')
  expect(data.mobile).toBe('9000000000')
  expect(data.sections.map((s) => s.key)).toContain('resumeHeadline')
  expect(data.sections.map((s) => s.key)).not.toContain('languages')
})

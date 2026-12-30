import { fireEvent, render, screen } from '@testing-library/react'
import CandidateRouteGuard from './CandidateRouteGuard'
import { getMine } from '../profile/data.js'

jest.mock('react-router-dom', () => ({ Navigate: ({ to }) => <p>go {to}</p> }), { virtual: true })
jest.mock('../firebase/firebase', () => ({ db: {}, auth: {}, normalizeMobile: (m) => m }))
jest.mock('../firebase/syncedCollection', () => ({ clearSyncedCollections: jest.fn() }))
jest.mock('../firebase/hrIndex', () => ({ forgetHrIndex: jest.fn() }))
jest.mock('../utils/candidateStatus', () => ({}))
jest.mock('../view/CandidateDashboard', () => ({ __esModule: true, default: ({ admissionId }) => <p>dashboard {admissionId}</p> }))
jest.mock('../profile/data.js', () => ({ getMine: jest.fn(), rememberMine: jest.fn(), signMine: jest.fn().mockResolvedValue() }))
jest.mock('../profile/ProfileForm.jsx', () => ({ __esModule: true, default: ({ onSign }) => (onSign ? <button onClick={() => onSign({ signature: 'data:' })}>Sign</button> : <p>cannot sign</p>) }))

const complete = { id: 'p1', name: 'A', phone: '9000000000', visitDates: ['01-DEC-2026'], reference: 'R', parentsNo: '9000000001', parentsRel: 'Father', spouseNo: '9000000002', spouseRel: 'Sister', tech: ['Python'], passOut: '2020-05', expYears: '0', companies: [] }
const open = (record) => {
  sessionStorage.setItem('sb_user', JSON.stringify({ mobile: '9000000000', role: 'candidate', verifiedAt: Date.now() }))
  getMine.mockResolvedValue(record)
  return render(<CandidateRouteGuard />)
}

test('no profile or an incomplete one: locked, no signing', async () => {
  const view = open(null)
  await screen.findByText(/not complete yet/)
  view.unmount()
  open({ ...complete, reference: '', spouseNo: '' })
  await screen.findByText('cannot sign')
  expect(screen.getByText(/still to fill: Reference, Spouse \/ sibling number and relation/)).toBeInTheDocument()
  expect(screen.queryByText(/dashboard/)).toBeNull()
})

test('complete but unsigned: only signing opens the dashboard, and the session remembers it', async () => {
  open(complete)
  fireEvent.click(await screen.findByText('Sign'))
  await screen.findByText('dashboard p1')
  expect(JSON.parse(sessionStorage.getItem('sb_user')).admissionId).toBe('p1')
})

test('already signed: straight to the dashboard', async () => {
  open({ ...complete, signature: 'data:' })
  await screen.findByText('dashboard p1')
})

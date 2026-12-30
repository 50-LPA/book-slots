// An HR a candidate adds while the admin dashboard is open must be found from the HRs tab without a page reload.
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import AdminDashboard from './AdminDashboard';

let mockHrs = [];
const mockHrCalls = [];
const mockLocation = { hash: '', pathname: '/' };
// Virtual: CRA's Jest can't resolve this package's exports map.
jest.mock('react-router-dom', () => ({ useLocation: () => mockLocation, useNavigate: () => () => {} }), { virtual: true });
jest.mock('../firebase/firebase', () => ({ db: {}, auth: { currentUser: { uid: 'a' } }, normalizeMobile: (m) => m }));
jest.mock('firebase/firestore', () => ({
  ...jest.requireActual('firebase/firestore'),
  collection: () => ({}), query: () => ({}), where: () => ({}), doc: () => ({}),
  onSnapshot: () => () => {},
  getDocs: async () => ({ docs: [], empty: true, forEach() {} }),
  getDoc: async () => ({ exists: () => false, data: () => ({}) }),
}));
jest.mock('../firebase/slotsService', () => ({
  subscribeToApprovedSlots: () => () => {},
  subscribeToPublicSlots: () => () => {},
  slotsSnapshotToUI: async () => [],
  getLeaves: async () => [],
  getCandidatesById: async () => new Map(),
  getCollectionDocs: async (name, opts) => {
    if (name !== 'hrs') return [];
    mockHrCalls.push(!!opts?.fresh);
    return mockHrs.map((h) => ({ id: h.id, data: () => h }));
  },
}));
jest.mock('../firebase/settingsService', () => ({
  ...jest.requireActual('../firebase/settingsService'),
  subscribeToSlotSettings: () => () => {},
}));
jest.mock('../profile/data.js', () => ({ synced: async () => {}, useCandidates: () => [] }));

const tab = (name) => fireEvent.click(screen.getAllByRole('button', { name })[0]);
const flush = () => act(async () => { await new Promise((r) => setTimeout(r, 0)); });

test('HRs tab picks up newly added HRs; search ignores surrounding spaces', async () => {
  mockHrs = [{ id: '1', name: 'Asha', mobile: '9000000001', email: 'asha@x.com', addedBy: 'Ravi' }];
  render(<AdminDashboard />);
  await flush();
  expect(mockHrCalls).toEqual([false]);

  mockHrs = [...mockHrs, { id: '2', name: 'Sujeet', mobile: '9000000002', email: 's@x.com', addedBy: 'Ravi' }];
  tab(/^HRs$/);
  await waitFor(() => expect(screen.getAllByText('Sujeet').length).toBeGreaterThan(0));

  for (const q of ['9000000002 ', ' sujeet ']) {
    fireEvent.change(screen.getByPlaceholderText('Search HRs'), { target: { value: q } });
    expect(screen.getAllByText('Sujeet').length).toBeGreaterThan(0);
    expect(screen.queryByText('Asha')).toBeNull();
  }

  fireEvent.click(screen.getByRole('button', { name: 'Reload HRs' }));
  await flush();
  tab(/^Home$/); // leaving the tab reads nothing
  await flush();
  tab(/^HRs$/); // after a Reload, opening the tab must not force a server read every time
  await flush();
  expect(mockHrCalls).toEqual([false, false, true, false]);
});

test('Added By filter lists names, not internal ids', async () => {
  sessionStorage.setItem('sb_admin_active_tab', 'hrs');
  mockHrs = [
    { id: '1', name: 'Asha', addedBy: 'Ravi Patil' },
    { id: '2', name: 'Sujeet', addedBy: 'AbCdEfGhIjKlMnOpQr12' },
  ];
  render(<AdminDashboard />);
  await flush();
  expect(screen.getAllByText('Sujeet').length).toBeGreaterThan(0); // the HR itself stays listed
  fireEvent.click(screen.getByRole('button', { name: /^Added By/ }));
  expect(screen.getByPlaceholderText('Search added by...')).toBeInTheDocument();
  expect(screen.getAllByRole('button', { name: /^Ravi Patil$/i }).length).toBeGreaterThan(0);
  expect(screen.queryByText(/AbCdEfGhIjKlMnOpQr12/i)).toBeNull();
});

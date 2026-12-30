// An HR a candidate adds while the admin dashboard is open must be found from the HRs tab without a page reload.
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import AdminDashboard from './AdminDashboard';

let mockHrs = [];
let mockCandidates = [];
let mockSlots = [];
const mockHrCalls = [];
const mockLocation = { hash: '', pathname: '/' };
// Virtual: CRA's Jest can't resolve this package's exports map.
jest.mock('react-router-dom', () => ({ useLocation: () => mockLocation, useNavigate: () => () => {} }), { virtual: true });
jest.mock('../firebase/firebase', () => ({ db: {}, auth: { currentUser: { uid: 'a' } }, normalizeMobile: (m) => m }));
jest.mock('firebase/firestore', () => ({
  ...jest.requireActual('firebase/firestore'),
  collection: () => ({}), query: () => ({}), where: () => ({}), doc: () => ({}),
  onSnapshot: (q, next) => { next({ docs: [], empty: true, forEach() {} }); return () => {}; },
  getDocs: async () => ({ docs: [], empty: true, forEach() {} }),
  getDoc: async () => ({ exists: () => false, data: () => ({}) }),
}));
jest.mock('../firebase/slotsService', () => ({
  ...jest.requireActual('../firebase/slotsService'),
  subscribeToApprovedSlots: () => () => {},
  subscribeToPublicSlots: () => () => {},
  slotsSnapshotToUI: () => [...mockSlots],
  getLeaves: async () => [],
  getCandidatesById: async () => new Map(),
  getCollectionDocs: async (name, opts) => {
    if (name === 'candidates') return mockCandidates.map((c) => ({ id: c.id, data: () => c }));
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
beforeEach(() => { sessionStorage.clear(); });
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

// The table rows left after typing `q` (the pending-request cards above the slots table are not filtered).
const searchFor = (box, q, names) => {
  fireEvent.change(screen.getByPlaceholderText(box), { target: { value: q } });
  return names.filter((n) => screen.queryAllByRole('table').some((t) => within(t).queryByText(n)));
};

test('Candidates search ignores surrounding spaces', async () => {
  sessionStorage.setItem('sb_admin_active_tab', 'candidates');
  const names = ['Anita Rao', 'Kiran Shah'];
  mockCandidates = [{ id: 'c1', name: names[0], mobile: '9000000011' }, { id: 'c2', name: names[1], mobile: '9000000022' }];
  render(<AdminDashboard />);
  await flush();
  expect(searchFor('Search candidates...', '   ', names)).toEqual(names);
  expect(searchFor('Search candidates...', ' anita ', names)).toEqual(['Anita Rao']);
  expect(searchFor('Search candidates...', '9000000022 ', names)).toEqual(['Kiran Shah']);
  mockCandidates = [];
});

test('Slots search: spaces ignored, and a name does not match every mobile', async () => {
  sessionStorage.setItem('sb_admin_active_tab', 'slots');
  const names = ['Mahadev More 2', 'Kiran Shah'];
  const slot = (id, candidateName, candidateMobile, company) => ({ id, candidateName, candidateMobile, company, status: 'Approved', date: new Date(), time: '12:00', technology: 'Python' });
  mockSlots = [slot('s1', names[0], '9000000011', 'Reactorq'), slot('s2', names[1], '9000000022', 'Infosys')];
  render(<AdminDashboard />);
  await flush();
  expect(searchFor('Search slot', '  ', names)).toEqual(names);
  expect(searchFor('Search slot', 'kiran', names)).toEqual(['Kiran Shah']);
  expect(searchFor('Search slot', ' mahadev more 2 ', names)).toEqual(['Mahadev More 2']);
  expect(searchFor('Search slot', ' infosys ', names)).toEqual(['Kiran Shah']);
  expect(searchFor('Search slot', ' 9000000011 ', names)).toEqual(['Mahadev More 2']);
  expect(searchFor('Search slot', '+90000 00022', names)).toEqual(['Kiran Shah']);
  expect(searchFor('Search slot', 'nobody', names)).toEqual([]);
  mockSlots = [];
});

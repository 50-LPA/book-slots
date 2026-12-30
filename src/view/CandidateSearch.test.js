// Candidate side search boxes (My Slots, Book Slot HR picker) ignore surrounding spaces.
import { act, fireEvent, render, screen } from '@testing-library/react';
import CandidateDashboard from './CandidateDashboard';
import BookSlot from './BookSlot';

const mockLocation = { state: null, hash: '', pathname: '/' };
const mockNavigate = () => {};
// Virtual: CRA's Jest can't resolve this package's exports map.
jest.mock('react-router-dom', () => ({ useLocation: () => mockLocation, useNavigate: () => mockNavigate, Link: 'a' }), { virtual: true });
jest.mock('../firebase/firebase', () => ({ db: {}, auth: {} }));
jest.mock('../context/AuthContext', () => ({ useAuth: () => ({ currentUser: null }) }));
jest.mock('firebase/firestore', () => ({
  ...jest.requireActual('firebase/firestore'),
  collection: () => ({}), query: () => ({}), where: () => ({}), doc: () => ({}),
  onSnapshot: () => () => {},
  addDoc: (...a) => mockAddDoc(...a),
}));
const mockAddDoc = jest.fn();
jest.mock('../firebase/hrIndex', () => ({ getMyHrs: async () => [] }));
jest.mock('../firebase/settingsService', () => ({
  ...jest.requireActual('../firebase/settingsService'),
  subscribeToSlotSettings: () => () => {},
}));
jest.mock('../firebase/slotsService', () => {
  const slot = (id, company, technology) => ({ id, company, technology, status: 'Approved', date: new Date(), time: '12:00', candidateMobile: '9000000011' });
  const slots = [slot('s1', 'Reactorq', 'Python'), slot('s2', 'Infosys', 'Java')];
  return {
    ...jest.requireActual('../firebase/slotsService'),
    getLeaves: async () => [],
    getSlotsForDate: async () => [],
    formatDateDDMMYYYY: () => '01/01/2026',
    isSlotPast: () => false,
    subscribeToCandidateSlots: (ids, cb) => { cb(slots); return () => {}; },
    subscribeToApprovedSlots: () => () => {},
    subscribeToPublicSlots: () => () => {},
  };
});

const flush = () => act(async () => { await new Promise((r) => setTimeout(r, 0)); });
const shown = (names) => names.filter((n) => screen.queryAllByText(n).length > 0);

test('My Slots search', async () => {
  sessionStorage.setItem('sb_user', JSON.stringify({ id: 'c1', name: 'Asha', mobile: '9000000011', role: 'candidate' }));
  sessionStorage.setItem('sb_candidate_active_nav', 'slots');
  render(<CandidateDashboard />);
  await flush();
  const names = ['Reactorq', 'Infosys'];
  const type = (value) => fireEvent.change(screen.getByPlaceholderText('Search slots...'), { target: { value } });
  expect(shown(names)).toEqual(names);
  type(' infosys ');
  expect(shown(names)).toEqual(['Infosys']);
  type('python ');
  expect(shown(names)).toEqual(['Reactorq']);
});

test('Book Slot HR picker', async () => {
  const names = ['Sujeet', 'Meera'];
  const view = render(<BookSlot hrList={[{ id: '1', name: 'Sujeet', company: 'Reactorq' }, { id: '2', name: 'Meera', company: 'Infosys' }]} />);
  await flush();
  // The picker shows once a free time is found: a coming weekday, 12:00, 1 hour.
  const { container } = view;
  const set = (el, value) => fireEvent.change(el, { target: { value } });
  const days = container.querySelectorAll('button.cursor-pointer.underline-offset-2');
  fireEvent.click(days[4]);
  set(container.querySelector('select[name=hour]'), '12');
  set(screen.getAllByLabelText('Duration hours')[0], '1');
  set(screen.getAllByLabelText('Duration minutes')[0], '0');
  fireEvent.click(screen.getAllByRole('button', { name: 'Check Availability' })[0]);
  await flush();
  const box = screen.getAllByPlaceholderText('Click to select HR')[0];
  fireEvent.focus(box);
  fireEvent.change(box, { target: { value: '  ' } });
  expect(shown(names)).toEqual(names);
  fireEvent.change(box, { target: { value: ' sujeet ' } });
  expect(shown(names)).toEqual(['Sujeet']);
  fireEvent.change(box, { target: { value: 'infosys ' } });
  expect(shown(names)).toEqual(['Meera']);

  // Admin changed the signed profile meanwhile: the rules refuse the booking and the profile is checked again.
  sessionStorage.setItem('sb_user', JSON.stringify({ id: 'c1', name: 'Asha', mobile: '9000000011', role: 'candidate', admissionId: 'p1' }));
  window.alert = jest.fn();
  jest.spyOn(console, 'error').mockImplementation(() => {}); // jsdom has no page reload
  mockAddDoc.mockRejectedValue(Object.assign(new Error('denied'), { code: 'permission-denied' }));
  fireEvent.mouseDown(screen.getAllByText('Meera')[0]);
  const round = container.querySelector('select[name=round]');
  set(round, [...round.options].map((o) => o.value).find(Boolean));
  fireEvent.click(screen.getAllByRole('button', { name: 'Book My Slot' })[0]);
  await flush(); await flush();
  expect(mockAddDoc).toHaveBeenCalledTimes(1);
  expect(window.alert).toHaveBeenCalledWith(expect.stringContaining('sign it if asked'));
  expect(JSON.parse(sessionStorage.getItem('sb_user')).admissionId).toBeUndefined();
});

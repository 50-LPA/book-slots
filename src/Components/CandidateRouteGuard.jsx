import React, { Suspense, lazy, useCallback, useState, useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import { doc, getDoc, updateDoc, collection, query, where, getDocs, serverTimestamp } from 'firebase/firestore';
import { signOut } from 'firebase/auth';
import { db, auth } from '../firebase/firebase';
import CandidateDashboard from '../view/CandidateDashboard';
import { clearSyncedCollections } from '../firebase/syncedCollection';
import { forgetHrIndex } from '../firebase/hrIndex';
import {
  fetchCandidateEventsFromFirestore,
  isCandidateInterviewOlderThanTwoWeeks,
} from '../utils/candidateStatus';

const MyAdmissionProfile = lazy(() => import('../profile/MyAdmissionProfile.jsx'));

const session = () => {
  try {
    return JSON.parse(sessionStorage.getItem('sb_user') || 'null') || {};
  } catch {
    return {};
  }
};

/**
 * Until the candidate's admission profile is complete (admin) and signed (candidate), it is the only page they get.
 * The signed profile's id is kept in the session, so this costs one read per login. firestore.rules check the
 * signature again on every booking.
 */
function SignatureGate() {
  const [admissionId, setAdmissionId] = useState(() => session().admissionId || '');
  const onSigned = useCallback((id) => {
    sessionStorage.setItem('sb_user', JSON.stringify({ ...session(), admissionId: id }));
    setAdmissionId(id);
  }, []);
  if (admissionId) return <CandidateDashboard admissionId={admissionId} />;

  const { mobile, name } = session();
  const logout = () => {
    sessionStorage.removeItem('sb_user');
    clearSyncedCollections();
    forgetHrIndex();
    signOut(auth).catch(() => {});
    window.location.replace('/login');
  };
  return (
    <div className="min-h-screen bg-gray-50">
      <header className="mb-3 flex items-center justify-between gap-3 bg-blue-100 px-4 py-3 md:px-8">
        <p className="truncate font-bold text-gray-900">
          <i className="fa-solid fa-calendar-check mr-2 text-purple-600" aria-hidden="true" />Book Slots{name ? ` · ${name}` : ''}
        </p>
        <button type="button" onClick={logout} className="flex-none rounded-lg bg-red-500 px-4 py-2 text-sm font-semibold text-white hover:bg-red-600">
          <i className="fa-solid fa-right-from-bracket mr-1.5" aria-hidden="true" />Log Out
        </button>
      </header>
      <main className="px-2 pb-4 sm:px-4 md:px-8">
        <Suspense fallback={<div className="p-6 text-center text-sm text-slate-500">Loading…</div>}>
          <MyAdmissionProfile mobile={mobile} onSigned={onSigned} />
        </Suspense>
      </main>
    </div>
  );
}

/**
 * Route-level guard for /candidate-dashboard.
 * Verifies session and that candidate is still active (admin may have deactivated,
 * or last interview was > 2 weeks ago).
 */
export default function CandidateRouteGuard() {
  const [state, setState] = useState('checking'); // 'checking' | 'allow' | 'redirect'
  const [redirectTo, setRedirectTo] = useState('/login');

  useEffect(() => {
    let cancelled = false;

    const run = async () => {
      try {
        const raw = sessionStorage.getItem('sb_user');
        const parsed = raw ? JSON.parse(raw) : null;
        const role = (parsed?.role || '').trim().toLowerCase();

        if (!parsed?.mobile) {
          if (!cancelled) setRedirectTo('/login');
          if (!cancelled) setState('redirect');
          return;
        }
        if (role === 'admin') {
          if (!cancelled) setRedirectTo('/admin-dashboard');
          if (!cancelled) setState('redirect');
          return;
        }

        // Login (or a previous visit) ran these exact checks recently; don't repeat them on every
        // reload. UI gate only: firestore.rules enforce activeCandidate() on bookings, and the dashboard
        // keeps live listeners on the candidate doc and slots.
        if (parsed.verifiedAt && Date.now() - parsed.verifiedAt < 60 * 60 * 1000) {
          if (!cancelled) setState('allow');
          return;
        }

        // For candidates: verify they are still active (admin deactivated or last interview > 2 weeks ago)
        const candidateId = String(parsed?.id || '').trim();
        const candidateMobile = String(parsed?.mobile || '').trim();
        if (candidateId || candidateMobile) {
          let candidateRef = candidateId ? doc(db, 'candidates', candidateId) : null;
          let snap = candidateRef ? await getDoc(candidateRef) : null;
          if ((!snap || !snap.exists()) && candidateMobile) {
            const q = query(collection(db, 'candidates'), where('mobile', '==', candidateMobile));
            const mobSnap = await getDocs(q);
            if (!mobSnap.empty) {
              snap = mobSnap.docs[0];
              candidateRef = doc(db, 'candidates', snap.id);
            }
          }

          if (snap && snap.exists()) {
            const data = snap.data();
            const candidateInfo = {
              id: snap.id,
              firestoreId: snap.id,
              mobile: candidateMobile,
              ...data,
            };
            const candidateSlots = await fetchCandidateEventsFromFirestore(candidateInfo, db);
            const isMoreThanTwoWeeks = isCandidateInterviewOlderThanTwoWeeks(
              candidateSlots,
              candidateInfo,
            );

            if (data.isActive === false || data.status === 'Inactive' || isMoreThanTwoWeeks) {
              if (data.isActive !== false && isMoreThanTwoWeeks && candidateRef) {
                try {
                  await updateDoc(candidateRef, { isActive: false, status: 'Inactive', updatedAt: serverTimestamp() });
                } catch (err) {
                  // ignore
                }
              }
              sessionStorage.removeItem('sb_user');
              signOut(auth).catch(() => {});
              if (!cancelled) setRedirectTo('/login');
              if (!cancelled) setState('redirect');
              return;
            }

            // Candidate is active; update session with fresh activation status from Firestore
            try {
              sessionStorage.setItem(
                'sb_user',
                JSON.stringify({
                  ...parsed,
                  id: snap.id,
                  firestoreId: snap.id,
                  mobile: candidateMobile,
                  name: (data.name || parsed?.name || '').trim(),
                  isActive: data.isActive !== false,
                  status: data.status || 'Active',
                  lastActivatedAt: data.lastActivatedAt || data.reactivatedAt || null,
                  verifiedAt: Date.now(),
                }),
              );
            } catch {
              // ignore
            }
          }
        }

        if (!cancelled) setState('allow');
      } catch {
        if (!cancelled) setRedirectTo('/login');
        if (!cancelled) setState('redirect');
      }
    };

    run();
    return () => { cancelled = true; };
  }, []);

  if (state === 'redirect') {
    return <Navigate to={redirectTo} replace />;
  }
  if (state === 'checking') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <span className="text-purple-600 font-medium">Loading…</span>
      </div>
    );
  }
  return <SignatureGate />;
}

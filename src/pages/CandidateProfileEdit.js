import { isQuotaError } from '../utils/quota';
import React, { useEffect, useMemo, useState } from 'react';
import PageHeader from '../Components/PageHeader';
import { collection, doc, getDocs, query, updateDoc, where, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase/firebase';
import {
  SelectedFields,
  SelectedToggle,
  selectionFormFromDoc,
  selectionPayload,
  validateSelection,
  SELECTION_FIELD_LABELS,
} from '../Components/CandidateSelectionFields';
import { techOf } from '../data/technologies';

// profile: the dashboard's live candidate record (listener), so opening this page reads nothing; queried without it.
export function CandidateProfileEditForm({ userName = '', hrs = [], profile = null, onBack, onLogout }) {
  const session = useMemo(() => {
    try {
      const raw = sessionStorage.getItem('sb_user');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }, []);
  const mobile = String(session?.mobile || '').trim();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [candidateDocId, setCandidateDocId] = useState('');
  const [showPreview, setShowPreview] = useState(false);
  const [form, setForm] = useState({
    experience: '',
    technology: [],
    ...selectionFormFromDoc(),
  });

  useEffect(() => {
    let cancelled = false;

    const loadProfile = async () => {
      try {
        setLoading(true);
        setError('');
        if (!mobile) return;

        const liveId = profile?.firestoreId || profile?.id;
        const d = liveId
          ? { id: liveId, data: () => profile }
          : (await getDocs(query(collection(db, 'candidates'), where('mobile', '==', mobile)))).docs[0];
        if (!d) {
          if (!cancelled) setError('Candidate profile not found.');
          return;
        }

        const data = d.data() || {};
        const techs = techOf(data);

        if (!cancelled) {
          setCandidateDocId(d.id);
          setForm({
            experience: String(data.experience || '').trim(),
            technology: techs,
            ...selectionFormFromDoc(data),
          });
        }
      } catch (err) {
        // The daily database limit is an admin matter: candidates see no error for it.
        if (!cancelled && !isQuotaError(err)) setError(err?.message || 'Failed to load profile.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadProfile();
    return () => {
      cancelled = true;
    };
  }, [mobile, session?.name]); // eslint-disable-line react-hooks/exhaustive-deps -- `profile` is read once on open

  const validate = () => {
    if (!candidateDocId) return 'Candidate profile not found.';
    return validateSelection(form);
  };

  const persist = async () => {
    try {
      setSaving(true);
      setError('');
      await updateDoc(doc(db, 'candidates', candidateDocId), {
        ...selectionPayload(form),
        // Selected candidates are deactivated and can no longer log in.
        isActive: false,
        status: 'Inactive',
        updatedAt: serverTimestamp(),
      });

      onLogout?.();
    } catch (err) {
      setShowPreview(false);
      setError(isQuotaError(err) ? 'Failed to update profile. Please try again later.' : err?.message || 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  const onSave = (e) => {
    e.preventDefault();
    if (!form.selected) return; // nothing else is edited here
    const msg = validate();
    setError(msg);
    if (msg) return;
    setShowPreview(true);
  };

  const previewRows = [
    ['Technology', form.technology.join(', ')],
    ['Experience', `${form.experience} years`],
    ...SELECTION_FIELD_LABELS.map(([k, label]) => {
      if (k === 'package') return [label, `${form[k]} LPA`];
      if (k === 'selectedDate' || k === 'joiningDate') {
        return [label, new Date(`${form[k]}T00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })];
      }
      return [label, form[k]];
    }),
  ];

  return (
    <form
      onSubmit={onSave}
      className="bg-white rounded-2xl shadow-md border border-slate-200 px-4 py-4 sm:px-6 sm:py-6"
    >
      <PageHeader
        icon="fa-id-card"
        title="My Profile"
        onBack={typeof onBack === 'function' ? onBack : undefined}
        backLabel="Back to dashboard"
      />

      {loading ? (
        <p className="text-sm text-slate-600">Loading profile...</p>
      ) : (
        <>
          {error ? <p className="mb-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}

          <div className="grid grid-cols-1 gap-3 md:grid-cols-4 mt-10">
            {/* From the admission profile, which only the admin edits. */}
            {[['Technology', 'fa-code', form.technology.join(', ')], ['Experience', 'fa-briefcase', form.experience && `${form.experience} years`]].map(([label, icon, value]) => (
              <div key={label} className="flex flex-col gap-1">
                <p className="text-xs sm:text-sm font-semibold text-slate-700"><i className={`fa-solid ${icon} mr-1.5 text-purple-500`} aria-hidden="true" />{label}</p>
                <p className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs sm:text-sm text-slate-700">{value || '-'}</p>
              </div>
            ))}
            <SelectedToggle
              checked={form.selected}
              onChange={(selected) => setForm((prev) => ({ ...prev, selected }))}
            />
          </div>

          <p className="mt-2 text-xs text-slate-500">Technology and experience come from your admission profile. Contact admin to change them.</p>

          {form.selected && <SelectedFields form={form} setForm={setForm} hrs={hrs} />}

          {form.selected && (
          <div className="mt-3 flex justify-end">
            <button
              type="submit"
              disabled={saving || loading}
              className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-600 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <i className="fa-regular fa-circle-check text-base" aria-hidden="true" />
              {saving ? 'Saving...' : 'Save'}
            </button>
          </div>
          )}
        </>
      )}

      {showPreview && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-3"
          onClick={() => !saving && setShowPreview(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="selected-preview-title"
            className="w-full max-w-md md:max-w-5xl rounded-xl bg-white shadow-lg px-4 py-3 md:px-6 md:py-4 max-h-[96dvh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 id="selected-preview-title" className="text-sm md:text-base font-semibold text-purple-600">
                  <i className="fa-solid fa-circle-check mr-1.5" aria-hidden="true" />
                  Confirm your details
                </h3>
                <p className="text-[11px] md:text-xs text-slate-600">Please check everything carefully before saving.</p>
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={() => setShowPreview(false)}
                className="btn-circle"
                aria-label="Close"
              >
                <i className="fa-solid fa-xmark text-sm" aria-hidden="true" />
              </button>
            </div>

            <dl className="mt-2 grid grid-cols-2 md:grid-cols-4 gap-px rounded-lg border border-slate-200 bg-slate-100 overflow-hidden">
              {previewRows.map(([label, value]) => (
                <div
                  key={label}
                  className={`flex flex-col-reverse bg-white px-3 py-1 md:py-1.5 min-w-0 ${
                    label === 'Aadhar Card Address' ? 'col-span-2' : ''
                  }`}
                >
                  <dt className="text-[10px] md:text-[11px] text-slate-500">{label}</dt>
                  <dd className="text-xs md:text-sm font-semibold text-slate-800 break-words">{value}</dd>
                </div>
              ))}
            </dl>

            <p className="mt-2 rounded-md bg-red-50 px-3 py-1.5 text-[11px] md:text-sm font-semibold text-red-600">
              <i className="fa-solid fa-triangle-exclamation mr-1.5" aria-hidden="true" />
              After saving, your account will be deactivated and marked as Selected. You will be logged out and won&apos;t be able to log in again.
            </p>

            <div className="mt-3 flex justify-between gap-2">
              <button
                type="button"
                disabled={saving}
                onClick={() => setShowPreview(false)}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-4 py-2 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
              >
                <i className="fa-solid fa-xmark" aria-hidden="true" />
                Cancel
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={persist}
                className="inline-flex items-center gap-1.5 rounded-full bg-red-500 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-red-600 disabled:opacity-60"
              >
                <i className={`fa-solid ${saving ? 'fa-spinner fa-spin' : 'fa-floppy-disk'}`} aria-hidden="true" />
                {saving ? 'Saving...' : 'Confirm & Save'}
              </button>
            </div>
          </div>
        </div>
      )}
    </form>
  );
}

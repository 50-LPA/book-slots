// Candidate's own admission profile ("Admission Profile" tab of the candidate dashboard): the A4 sheet the admin
// fills in, view only except for the candidate's signature (once). Linked by mobile: admissionProfiles.phone == the login mobile (read once per page load, shared with My Resume).
import { Suspense, lazy, useEffect, useState } from 'react'
import { normalizeMobile } from '../firebase/firebase'
import { getMine, rememberMine, signMine } from './data.js'
import { profileMissing } from './options.js'
import { Card, Loading } from './ui.jsx'
import { Toaster } from './toast.jsx'
import { isQuotaError } from '../utils/quota'
const ProfileForm = lazy(() => import('./ProfileForm.jsx'))

// onSigned(profile id): set by the login gate (CandidateRouteGuard), which shows only this page until the profile is signed.
export default function MyAdmissionProfile({ mobile, onBack, onSigned }) {
  const phone = normalizeMobile(mobile).slice(-10)
  const [record, setRecord] = useState() // undefined = loading, null = none yet
  const [error, setError] = useState('')

  useEffect(() => {
    getMine(phone)
      .then(setRecord)
      .catch((err) => setError(isQuotaError(err) ? 'quota' : err.message))
  }, [phone])

  const signedId = record?.signature ? record.id : null
  useEffect(() => { if (signedId) onSigned?.(signedId) }, [signedId, onSigned])
  const missing = record && !record.signature ? profileMissing(record) : []

  const sign = async (signed) => {
    try {
      await signMine(record.id, signed)
    } catch (err) {
      throw isQuotaError(err) ? new Error('Please try again later.') : err // no limit wording for candidates
    }
    rememberMine(phone, { ...record, ...signed }) // reopening the tab shows it signed
    setRecord({ ...record, ...signed })
  }

  return (
    <div className="sp-root font-lato text-sm">
      {onSigned && record !== undefined && !signedId && (
        <div role="alert" className="mb-3 flex flex-wrap items-center gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-amber-900">
          <p className="min-w-0 flex-1">
            <b className="block">{record && !missing.length ? 'Please sign your admission profile to continue' : 'Your admission profile is not complete yet'}</b>
            {record && !missing.length ? 'Read it, then click Sign. Slot booking and everything else opens once it is signed.'
              : `Contact admin to complete it${missing.length ? ` (still to fill: ${missing.map((m) => m.text).join(', ')})` : ''}. You can then sign it and use the application.`}
          </p>
          {(!record || missing.length > 0) && (
            <button type="button" onClick={() => window.location.reload()} className="h-9 rounded-full border border-amber-400 bg-white px-4 font-bold hover:bg-amber-100">Check again</button>
          )}
        </div>
      )}
      {/* The daily database limit is an admin matter: no error wording for candidates. */}
      {error === 'quota' ? <Card><p className="text-sm text-slate-500">Your admission profile will be available shortly. Please check back later.</p></Card>
        : error ? <Card><p className="text-sm text-red-600">Could not load your admission profile: {error}</p></Card>
        : record === undefined || (onSigned && signedId) ? <Loading />
        : record === null ? <Card><p className="text-sm text-slate-500">Your admission profile hasn't been created yet. Please contact admin.</p></Card>
        : (
          <Suspense fallback={<Loading />}>
            <ProfileForm record={record} readOnly mine onSign={missing.length ? undefined : sign} onBack={onBack} />
          </Suspense>
        )}
      <Toaster />
    </div>
  )
}

import { useEffect, useRef, useState } from 'react'
import { Button } from './ui.jsx'
import { cached, getResume } from './data.js'
import { naukriPlan } from './naukri.js'
import { toast } from './toast.jsx'

const NAUKRI = 'https://www.naukri.com'
const BOOKMARK = `javascript:(()=>{const s=document.createElement('script');s.src='${window.location.origin}/naukri-fill.js?'+Date.now();document.head.append(s)})()`

// Admin only (Admission Profile of a saved candidate). Prepares the candidate's Naukri sections and hands them to the one
// Naukri tab it opens; there the bookmark (public/naukri-fill.js) fills the forms. No Naukri password is asked for or kept.
export default function NaukriFill({ id, record }) {
  const [plan, setPlan] = useState(null) // { name, mobile, email, sections }
  const [chosen, setChosen] = useState([])
  const [agreed, setAgreed] = useState(false)
  const [busy, setBusy] = useState(false)
  const tab = useRef(null), send = useRef(null)
  const link = (a) => a?.setAttribute('href', BOOKMARK) // React blocks javascript: links set as a prop

  useEffect(() => {
    const on = (e) => {
      if (e.origin !== NAUKRI || !tab.current || e.source !== tab.current || e.data?.type !== 'naukri-fill:ready' || !send.current) return
      e.source.postMessage({ type: 'naukri-fill:data', ...send.current }, NAUKRI)
    }
    window.addEventListener('message', on)
    return () => window.removeEventListener('message', on)
  }, [])

  const ready = !!(cached(id) ?? record)?.hasResume // the resume is the source of almost every field

  const prepare = async () => {
    setBusy(true)
    try {
      const c = cached(id) ?? record, r = await getResume(id)
      if (!r) return toast('Build and save this candidate\'s resume first.', { tone: 'error' })
      const sections = naukriPlan(c, r)
      setPlan({ name: c.name, mobile: c.phone, email: r.email ?? '', sections })
      setChosen(sections.map((s) => s.key))
      setAgreed(false)
    } catch (err) {
      toast('Could not load the resume: ' + err.message, { tone: 'error' })
    } finally {
      setBusy(false)
    }
  }
  const open = () => {
    send.current = { ...plan, sections: plan.sections.filter((s) => chosen.includes(s.key)) }
    tab.current = window.open(`${NAUKRI}/mnjuser/profile`, 'naukri-autofill') // same name = always the same single tab
    if (!tab.current) toast('Allow pop-ups for this site, then try again.', { tone: 'error' })
  }

  return (
    <section aria-labelledby="naukri-fill" className="mt-4 rounded-2xl border border-gray-200 bg-white p-4 font-lato text-sm text-gray-700 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="naukri-fill" className="text-base font-bold text-gray-900">Naukri profile</h2>
        <Button variant="plain" onClick={prepare} disabled={busy || !ready}>{busy ? 'Loading…' : plan ? 'Reload details' : 'Prepare autofill'}</Button>
      </div>
      {!ready && <p className="mt-2 text-amber-700">Create and save this candidate's resume first. Autofill starts from the resume and the admission profile.</p>}
      {plan && <>
        <p className="mt-2">First time in this browser: drag this to the bookmarks bar{' '}
          <a ref={link} onClick={(e) => { e.preventDefault(); toast('Drag this button to your bookmarks bar.') }} className="mx-1 inline-block cursor-grab rounded-full border border-brand-500 px-3 py-0.5 font-bold text-brand-600">Fill Naukri</a>
          {' '}or{' '}
          <button type="button" className="underline" onClick={() => navigator.clipboard.writeText(BOOKMARK).then(() => toast('Copied. Add a bookmark and paste this as its address.'), () => toast('Could not copy. Drag the button instead.', { tone: 'error' }))}>copy its address</button>.
        </p>
        <ul className="mt-3 grid gap-2 md:grid-cols-2">
          {plan.sections.map((s) => (
            <li key={s.key} className="rounded-xl border border-gray-200 p-3">
              <label className="flex items-center gap-2 font-bold text-gray-900">
                <input type="checkbox" checked={chosen.includes(s.key)} onChange={() => setChosen((l) => (l.includes(s.key) ? l.filter((k) => k !== s.key) : [...l, s.key]))} />
                {s.label}
              </label>
              {s.rows.map((r, i) => <p key={i} className="mt-1 whitespace-pre-line break-words text-xs">{r.title}: {r.fields.filter((f) => f.value !== true).map((f) => [f.value].flat().join(', ')).join(' · ')}</p>)}
              {s.notes.map((n) => <p key={n} className="mt-1 text-xs text-amber-700">{n}</p>)}
            </li>
          ))}
        </ul>
        <label className="mt-3 flex items-center gap-2"><input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} /> The candidate agreed to this and confirmed these details are true.</label>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <Button onClick={open} disabled={!agreed || !chosen.length}>Open Naukri</Button>
          <span className="text-xs text-gray-500">Log in as the candidate there, click the bookmark, then fill the complete profile or one section at a time. Check each form and click Naukri's Save. Keep this page open.</span>
        </div>
      </>}
    </section>
  )
}

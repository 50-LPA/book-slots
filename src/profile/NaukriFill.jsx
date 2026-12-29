import { useEffect, useMemo, useRef, useState } from 'react'
import { Button } from './ui.jsx'
import { adminGetNaukriLogin, adminSetNaukriLogin } from '../firebase/firebase'
import { ICONS, Icon } from './icons.jsx'
import { naukriMissing, naukriPlan } from './naukri.js'
import { toast } from './toast.jsx'

const NAUKRI = 'https://www.naukri.com'
// Asks this app tab for the filler code and runs it (Naukri's login page doesn't load scripts from other sites).
const BOOKMARK = `javascript:(()=>{const a='${window.location.origin}',o=window.opener,m='On the resume page of the candidate, enter the password and click Fill Naukri. Then click this in the Naukri tab it opens.';if(location.origin!=='${NAUKRI}'||!o)return alert(m);const t=setTimeout(()=>alert(m),5000);const h=e=>{if(e.origin!==a||e.source!==o||e.data?.type!=='naukri-fill:code')return;clearTimeout(t);removeEventListener('message',h);window.__naukriFillApp=a;const s=document.createElement('script');s.textContent=e.data.code;document.head.append(s)};addEventListener('message',h);o.postMessage({type:'naukri-fill:start'},a)})()`

const TAB = 'naukri-autofill' // same name = always the same single tab
let tab = null // that tab, kept while moving between candidates

// Admin only, above the resume editor. Sends the resume as it is on screen (saving it first) to one Naukri tab, where
// public/naukri-fill.js logs in, fills the profile and saves it. The bookmark starts that code once; while the tab stays
// open, later clicks here reach it directly. The login is stored
// encrypted by the admin-auth function (admins only), never in the resume or the browser.
export default function NaukriFill({ candidate, resume, dirty, save, saveRef, onShow }) {
  const sections = useMemo(() => naukriPlan(candidate, resume), [candidate, resume])
  const missing = useMemo(() => naukriMissing(candidate, resume), [candidate, resume])
  const complete = !missing.profile.length && !missing.resume.length
  const [off, setOff] = useState([]) // sections not to fill
  const [typedUser, setUser] = useState(null)
  const [pass, setPass] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [panel, setPanel] = useState('') // 'sections' | 'bookmark' | '' (closed)
  const [sent, setSent] = useState(false) // logged in there once: the password is optional from then on
  const auth = useRef(null), accepted = useRef(null), now = useRef(null)
  const [stored, setStored] = useState(null) // { user, pass } on the server; null = not loaded
  const [storing, setStoring] = useState(false)
  const user = typedUser ?? (stored?.user || resume.email || '')
  const changed = !!stored && (pass !== stored.pass || (user.trim() !== stored.user && (!!pass || typedUser !== null)))
  const chosen = sections.filter((s) => !off.includes(s.key))
  now.current = { complete, dirty, save, data: { name: candidate.name, mobile: candidate.phone, email: resume.email ?? '', sections: chosen } }
  const link = (a) => a?.setAttribute('href', BOOKMARK) // React blocks javascript: links set as a prop

  useEffect(() => {
    let on = true
    adminGetNaukriLogin({ id: candidate.id }).then(({ data }) => {
      if (!on) return
      setStored({ user: data.user, pass: data.pass })
      setPass((p) => p || data.pass)
    }).catch((err) => on && toast('Could not load the saved Naukri login: ' + err.message, { tone: 'error' }))
    return () => { on = false }
  }, [candidate.id])
  // Stores the login when it was changed; also runs with every resume save.
  const storeLogin = async () => {
    if (!changed || storing) return
    const next = { user: user.trim(), pass }
    setStoring(true)
    try {
      await adminSetNaukriLogin({ id: candidate.id, ...next })
      setStored(next)
      toast(next.user || next.pass ? 'Naukri login saved.' : 'Naukri login removed.')
    } catch (err) {
      toast('Could not save the Naukri login: ' + err.message, { tone: 'error' })
    } finally {
      setStoring(false)
    }
  }
  useEffect(() => { if (saveRef) saveRef.current = storeLogin })

  const post = () => tab.postMessage({ type: 'naukri-fill:data', ...now.current.data, auth: auth.current }, NAUKRI)
  useEffect(() => {
    const on = async (e) => {
      if (e.origin !== NAUKRI || !tab || e.source !== tab || !auth.current) return
      const type = e.data?.type
      if (!now.current.complete && /start|ready/.test(type)) return toast('Complete the admission profile and resume first.', { tone: 'error' }) // bookmark clicked after an edit
      if (type === 'naukri-fill:start') {
        const res = await fetch('/naukri-fill.js', { cache: 'no-cache' }).catch(() => null)
        if (!res?.ok) return toast('Could not load the autofill code. Check the connection and click the bookmark again.', { tone: 'error' })
        e.source.postMessage({ type: 'naukri-fill:code', code: await res.text() }, NAUKRI)
      }
      if (type === 'naukri-fill:ready') post()
      if (type === 'naukri-fill:busy') { accepted.current?.(true); toast('Naukri is still being filled. Try again when it has finished.', { tone: 'error' }) }
      if (type === 'naukri-fill:accepted') {
        accepted.current?.(true)
        auth.current = { user: auth.current.user, pass: '' } // handed over once
        setSent(true)
        if (now.current.dirty) now.current.save() // the saved resume and Naukri stay the same
      }
    }
    window.addEventListener('message', on)
    return () => window.removeEventListener('message', on)
  }, [])

  const fill = async () => {
    auth.current = { user: user.trim(), pass }
    setShowPass(false)
    storeLogin()
    if (tab && !tab.closed) { // still running there from last time? Then no bookmark click is needed
      const answer = new Promise((done) => { accepted.current = done; setTimeout(() => done(false), 1200) })
      tab.focus()
      post()
      if (await answer) return
    }
    tab = window.open(`${NAUKRI}/mnjuser/profile`, TAB)
    if (!tab) return toast('Allow pop-ups for this site, then try again.', { tone: 'error' })
    toast('In the Naukri tab, click "Fill Naukri" in the bookmarks bar.')
  }

  return (
    <section aria-labelledby="naukri-fill" className="mb-4 print:hidden rounded-2xl border border-gray-200 bg-white p-4 font-lato text-sm text-gray-700 shadow-sm">
      <div className="flex flex-wrap items-center gap-3">
        <h2 id="naukri-fill" className="whitespace-nowrap text-base font-bold text-gray-900">Naukri profile</h2>
        <input aria-label="Naukri ID" title="Naukri ID" value={user} onChange={(e) => setUser(e.target.value)} placeholder="Email ID / Username" autoComplete="off" spellCheck={false} className="h-8 min-w-0 flex-1 basis-48 rounded-lg border border-gray-300 px-3 text-sm sm:max-w-64" />
        <div className="relative min-w-0 flex-1 basis-48 sm:max-w-56">
          <input aria-label="Naukri password" type={showPass ? 'text' : 'password'} value={pass} onChange={(e) => setPass(e.target.value)} placeholder="Enter Naukri password" autoComplete="new-password" spellCheck={false} className="block h-8 w-full rounded-lg border border-gray-300 pl-3 pr-9 text-sm" />
          <button type="button" onClick={() => setShowPass((v) => !v)} aria-label={showPass ? 'Hide password' : 'Show password'} title={showPass ? 'Hide password' : 'Show password'} className="absolute inset-y-0 right-0 flex w-9 items-center justify-center text-gray-500 hover:text-gray-800">
            <Icon d={showPass ? ICONS.eyeOff : ICONS.eye} className="h-4 w-4" />
          </button>
        </div>
        {changed && <Button variant="plain" onClick={storeLogin} disabled={storing}>{storing ? 'Saving…' : 'Save login'}</Button>}
        <Button onClick={fill} title={complete ? '' : 'Complete the admission profile and resume first'} disabled={!complete || !chosen.length || !user.trim() || !(pass || sent)}>Fill Naukri</Button>
        {[['sections', `Sections (${chosen.length}/${sections.length})`], ['bookmark', 'Add bookmark']].map(([k, label]) => (
          <button key={k} type="button" aria-expanded={panel === k} onClick={() => setPanel((v) => (v === k ? '' : k))} className="whitespace-nowrap font-bold text-brand-600">{label} {panel === k ? '▴' : '▾'}</button>
        ))}
      </div>
      {!complete && (
        <div role="status" className="mt-3 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-amber-900">
          <b>Fill Naukri is locked: {missing.profile.length + missing.resume.length} missing.</b> Click one to go there and complete it.
          {[['Admission profile', missing.profile, (at) => { window.location.hash = `#/c/${candidate.id}/at/${at}` }], ['Resume', missing.resume, onShow]].map(([title, items, show]) => items.length > 0 && (
            <div key={title} className="mt-2 flex flex-wrap items-center gap-1.5">
              <b className="text-xs">{title}:</b>
              {items.map((x) => <button key={x.text} type="button" onClick={() => show?.(x.at)} className="rounded-full border border-amber-400 bg-white px-2.5 py-0.5 text-left text-xs font-bold hover:bg-amber-100">{x.text} →</button>)}
            </div>
          ))}
        </div>
      )}
      {panel === 'sections' && (
        <ul className="mt-3 grid gap-2 md:grid-cols-2">
          {sections.map((s) => (
            <li key={s.key} className="rounded-xl border border-gray-200 p-3">
              <label className="flex items-center gap-2 font-bold text-gray-900">
                <input type="checkbox" checked={!off.includes(s.key)} onChange={() => setOff((l) => (l.includes(s.key) ? l.filter((k) => k !== s.key) : [...l, s.key]))} />
                {s.label}
              </label>
              {s.rows.map((r, i) => <p key={i} className="mt-1 whitespace-pre-line break-words text-xs">{r.title}: {r.fields.filter((f) => f.value !== true).map((f) => [f.value].flat().join(', ')).join(' · ')}</p>)}
              {s.notes.map((n) => <p key={n} className="mt-1 text-xs text-amber-700">{n}</p>)}
            </li>
          ))}
        </ul>
      )}
      {panel === 'bookmark' && (
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-gray-200 bg-gray-50 p-3">
          <a ref={link} onClick={(e) => { e.preventDefault(); toast('Drag this button up to the bookmarks bar.') }} className="inline-block cursor-grab rounded-full border-2 border-brand-500 bg-white px-4 py-1 font-bold text-brand-600">Fill Naukri</a>
          <p className="min-w-0 flex-1 basis-72"><b>Once per browser:</b> press Ctrl + Shift + B (Mac: Cmd + Shift + B) to show the bookmarks bar, then drag this button onto it.{' '}
            <button type="button" className="underline" onClick={() => navigator.clipboard.writeText(BOOKMARK).then(() => toast('Copied. Add a bookmark and paste this as its address.'), () => toast('Could not copy. Drag the button instead.', { tone: 'error' }))}>Can't drag? Copy its address</button>
          </p>
        </div>
      )}
    </section>
  )
}

// The admission profile flow in a real browser, driven over the DevTools protocol. Started by run.sh, never on its own.
// Seeds the emulators, then plays admin and candidate in turn; screenshots go to $OUT.
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'
const { server } = await import('./serve.mjs')
const { getAuth } = await import('firebase-admin/auth'), { getFirestore } = await import('firebase-admin/firestore'), { getApps, initializeApp } = await import('firebase-admin/app')
const app = getApps()[0] ?? initializeApp({ projectId: 'demo-e2e' }), A = getAuth(app), D = getFirestore(app)
const mail = (m) => m + '@demo-e2e.firebaseapp.com', sleep = (ms) => new Promise((r) => setTimeout(r, ms))
await A.createUser({ uid: 'adm', email: mail('9999999999'), password: '999999' }); await D.doc('admin/adm').set({ name: 'Admin', phone: '9999999999' })
const now = new Date(), full = { visitDates: ['01-DEC-2026'], reference: 'R K', parentsNo: '9000000091', parentsRel: 'Father', spouseNo: '9000000092', spouseRel: 'Sister', tech: ['Python'], passOuts: [{ type: 'graduation', date: '2020-05' }], passOut: '2020-05', expYears: '0', expMonths: '', companies: [], signDate: '01-DEC-2026', createdAt: now, updatedAt: now }
await D.doc('admissionProfiles/p1').set({ ...full, name: 'Asha Patil', phone: '9000000001', phase: 'confirmed', signature: '' })
await D.doc('admissionProfiles/p2').set({ ...full, name: 'Inq Person', phone: '9000000002', phase: 'inquiry', signature: '' })
// Snap Chromium can only write inside its own folder.
const snap = os.homedir() + '/snap/chromium/common'
const prof = fs.mkdtempSync((fs.existsSync(snap) ? snap : os.tmpdir()) + '/e2e-')
const chrome = spawn(process.env.CHROME, ['--headless=new', '--remote-debugging-port=9333', '--user-data-dir=' + prof, '--no-first-run', '--window-size=1500,1100', '--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1', 'about:blank'], { stdio: 'ignore' })
let bad = 0; const ck = (n, ok, x = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', n, ok ? '' : x) }
let ws, id = 0; const wait = new Map(), errs = []
const send = (method, params = {}) => new Promise((r) => { ws.send(JSON.stringify({ id: ++id, method, params })); wait.set(id, r) })
const js = async (e) => { const r = await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails.exception?.description ?? r.result.exceptionDetails)); return r.result?.result?.value }
const until = async (n, e, ms = 9000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await js(e).catch(() => 0)) return true; await sleep(100) } throw new Error('timeout: ' + n + ' | ' + (await js('document.body.innerText.slice(0,900)'))) }
const text = (t, ms) => until(t, `document.body.innerText.includes(${JSON.stringify(t)})`, ms)
const click = async (sel, t) => { const q = `[...document.querySelectorAll(${JSON.stringify(sel)})].find(e=>e.getClientRects().length&&${t ? `(e.innerText.trim()+' '+(e.ariaLabel||'')+' '+(e.title||'')).includes(${JSON.stringify(t)})` : 'true'})`; await until('click ' + sel + ' ' + t, `!!${q}`); await js(`${q}.click()`) }
const type = async (sel, v) => { await until(sel, `!!document.querySelector(${JSON.stringify(sel)})`); await js(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});Object.getOwnPropertyDescriptor(e.tagName==='SELECT'?HTMLSelectElement.prototype:HTMLInputElement.prototype,'value').set.call(e,${JSON.stringify(v)});e.dispatchEvent(new Event(e.tagName==='SELECT'?'change':'input',{bubbles:true}))})()`) }
const login = async (m, p) => { await send('Page.navigate', { url: 'http://127.0.0.1:4555/login' }); await type('input[placeholder="Enter mobile number"]', m); await type('input[placeholder="Enter password"]', p); await click('button[type=submit]') }
const go = (h) => js(`location.hash=${JSON.stringify(h)}`)
const shot = async (n) => fs.writeFileSync(process.env.OUT + '/' + n + '.png', Buffer.from((await send('Page.captureScreenshot', {})).result.data, 'base64'))
const P = async (i = 'p1') => (await D.doc('admissionProfiles/' + i).get()).data()
const signNow = async () => {
  await click('button', 'Sign'); await until('pad', `!!document.querySelector('canvas')`); await sleep(400)
  const b = await js(`(()=>{const r=document.querySelector('canvas').getBoundingClientRect();return [r.x,r.y,r.width,r.height]})()`)
  const m = (type, x, y) => send('Input.dispatchMouseEvent', { type, x: b[0] + b[2] * x, y: b[1] + b[3] * y, button: 'left', buttons: 1, clickCount: 1 })
  await m('mousePressed', .2, .6); for (let i = 1; i <= 12; i++) await m('mouseMoved', .2 + i * .045, .6 + (i % 2 ? -.25 : .15)); await m('mouseReleased', .74, .6)
  await click('button', 'Save signature'); await text('You can sign only once'); await click('dialog button', 'Save signature')
}
try {
  for (let i = 0; i < 80 && !ws; i++) { try { const t = (await (await fetch('http://127.0.0.1:9333/json')).json()).find((x) => x.type === 'page'); ws = new WebSocket(t.webSocketDebuggerUrl) } catch { await sleep(150) } }
  await new Promise((r) => { ws.onopen = r })
  ws.onmessage = (e) => { const d = JSON.parse(e.data); if (d.id) { wait.get(d.id)?.(d); wait.delete(d.id) } else if (d.method === 'Runtime.exceptionThrown') errs.push(d.params.exceptionDetails.exception?.description ?? d.params.exceptionDetails.text); else if (d.method === 'Page.javascriptDialogOpening') { errs.push('dialog: ' + d.params.message); send('Page.handleJavaScriptDialog', { accept: true }) } }
  await send('Page.enable'); await send('Runtime.enable')

  await login('9999999999', '999999'); await click('button', 'Candidates')
  const add = async (n) => { await click('button', 'Add New Candidate'); await until('profiles', `!!document.querySelector('#add-cand-name')`); await sleep(700); await type('#add-cand-name', n); await js(`document.querySelector('#add-cand-name').focus()`); await until('match', `!!document.querySelector('#add-cand-name-list li')`); await js(`document.querySelector('#add-cand-name-list li').dispatchEvent(new MouseEvent('mousedown',{bubbles:true,cancelable:true}))`); await text('Filled from') }
  await add('Inq'); ck('add form warns: inquiry + shows reference', await js(`document.body.innerText.includes('still an Inquiry')&&document.body.innerText.includes('their reference is R K')`))
  await click('button', 'Add Candidate'); await text('Set it to Confirmed in Admission Profiles'); ck('login refused for an inquiry profile', (await D.collection('candidates').get()).empty)
  await click('button', 'Back to candidates'); await add('Asha'); await type('#add-cand-name', 'Typed Other'); const pw = await js(`[...document.querySelectorAll('input')].find(e=>e.maxLength===6)?.value`)
  await click('button', 'Add Candidate'); await sleep(1500)
  const cs = (await D.collection('candidates').get()).docs; const uid = cs[0]?.id
  ck('login created, name/technology/experience from the profile', cs.length === 1 && cs[0].data().name === 'Asha Patil' && cs[0].data().technologies?.[0] === 'Python' && cs[0].data().experience === '0', JSON.stringify(cs[0]?.data()))
  await until('icon', `!!document.querySelector('[aria-label*="waiting for the candidate to sign"]')`); ck('candidate list shows "waiting for the candidate to sign"', true)

  await js('sessionStorage.clear()'); await login('9000000001', pw); await text('Please sign your admission profile to continue'); await text('CANDIDATE SIGNATURE'); ck('candidate is held at the profile', !(await js(`document.body.innerText.includes('My HRs')`))); await shot('gate')
  await signNow(); await text('My HRs'); ck('signing opens the dashboard and is saved', /^data:image/.test((await P()).signature)); await shot('dashboard')
  await D.doc('events/e1').set({ candidateMobile: '9000000001', candidateId: '9000000001', candidateName: 'Asha Patil', status: 'Approved', company: 'X', date: '2026-12-31', start: '2026-12-31T10:00:00Z', end: '2026-12-31T10:30:00Z', feedback: '' })

  await js('sessionStorage.clear()'); await login('9999999999', '999999'); await click('button', 'Candidates'); await until('signed', `!!document.querySelector('[aria-label="Admission profile signed"]')`); ck('candidate list shows signed', true)
  await click('button.bg-amber-400'); await text('come from the admission profile'); ck('name and experience locked in Edit', await js(`document.querySelector('input[placeholder="Enter candidate name"]').disabled&&document.querySelector('input[placeholder^="0–20"]').disabled`)); await shot('edit')
  await sleep(500); const edit = async (m) => { await type('input[type=tel]', m); await click('button', 'Update Candidate') }
  await edit('9999999999'); await text('already registered'); ck('refused login change stays on the form with the reason', await js(`document.body.innerText.includes('Update Candidate')`))
  await edit('9000000002'); await text("already on Inq Person's admission profile"); ck('mobile of another profile refused', (await P()).phone === '9000000001')
  await D.doc('admissionProfiles/p1').update({ reference: 'x'.repeat(300) }); await edit('9000000005'); await until('error', `!!document.querySelector('.bg-red-50')&&!document.body.innerText.includes('already on')&&document.body.innerText.includes('Update Candidate')`)
  await until('settled', `!document.body.innerText.includes('Saving…')`)
  ck('rejected save: login goes back to the old mobile', (await A.getUser(uid)).email === mail('9000000001') && (await D.doc('candidates/' + uid).get()).data().mobile === '9000000001' && (await P()).phone === '9000000001')
  await D.doc('admissionProfiles/p1').update({ reference: 'R K' })
  await type('input[type=tel]', '9000000005'); await click('button', 'Update Candidate'); await sleep(2500)
  const p = await P(), c = (await D.doc('candidates/' + uid).get()).data(), e = (await D.doc('events/e1').get()).data(), u = await A.getUser(uid)
  ck('mobile change moves login, record, profile and slot together', p.phone === '9000000005' && c.mobile === '9000000005' && e.candidateMobile === '9000000005' && u.email === mail('9000000005'), JSON.stringify([p.phone, c.mobile, e.candidateMobile, u.email]))
  ck('mobile change removes the signature', p.signature === '')

  await click('button', 'Admission Profiles'); await go('#/c/p1'); await until('form', `!!document.querySelector('[data-at=details] input[type=tel]')`); await sleep(500)
  await type('[data-at=details] input[type=tel]', '9000000007'); await click('button', 'Save'); await text('is the login mobile of'); ck('profile refuses to change a login mobile', (await P()).phone === '9000000005')
  await type('[data-at=details] input[type=tel]', '9000000002'); await click('button', 'Save'); await text('A mobile can have only one admission profile'); ck('duplicate mobile: no "Save anyway"', !(await js(`document.body.innerText.includes('Save anyway')`))); await click('dialog button', 'Cancel')
  await type('[data-at=details] input[type=tel]', '9000000005'); await type('[data-at=details] input[type=email]', 'asha@example.com'); await sleep(200)
  await sleep(4500)
  const fit = await js(`(()=>{const f=document.querySelector('form'),b=f.getBoundingClientRect(),l=Math.max(...[...f.querySelectorAll('section,p,ol')].map(x=>x.getBoundingClientRect().bottom));return [f.scrollHeight,f.clientHeight,Math.round(b.bottom-l)]})()`); ck('A4 sheet still fits on one page', fit[0] <= fit[1], fit); console.log('     sheet', fit)
  await js(`document.querySelector('form').scrollIntoView()`); await shot('sheet')
  await js(`[...document.querySelectorAll('[data-at=tech] label')].find(l=>l.innerText.includes('PHP')).click()`); await click('button', 'Save'); await sleep(1500)
  const c2 = (await D.doc('candidates/' + uid).get()).data(); ck('profile save updates the login technology and keeps email', c2.technologies?.join() === 'Python,PHP' && (await P()).email === 'asha@example.com', JSON.stringify(c2.technologies))

  await js('sessionStorage.clear()'); await login('9000000005', pw); await text('Please sign your admission profile to continue'); ck('new mobile logs in with the same password, must sign again', true)
  await signNow(); await text('My HRs'); ck('second signature accepted', /^data:image/.test((await P()).signature))
  await click('button', 'My Resume'); await until('resume', `[...document.querySelectorAll('input')].some(i=>i.value==='asha@example.com')`); ck('resume gets the email from the profile', true)
  await js(`localStorage.clear()`); await js('sessionStorage.clear()')

  await login('9999999999', '999999'); await click('button', 'Admission Profiles'); await text('Asha Patil'); await go('#/c/p1'); await until('form', `!!document.querySelector('[aria-label="Advance amount paid"]')`); await sleep(500)
  await type('[aria-label="Advance amount paid"]', '5000'); await click('button', 'Save'); await sleep(1500); ck('advance payment keeps the signature', (await P()).advanceAmount === '5000' && !!(await P()).signature)
  await type('[data-at=details] input[type=email]', 'new@example.com'); await click('button', 'Save'); await text('Save and ask for a new signature?'); await click('dialog button', 'Save'); await sleep(1500); ck('any other edit asks, then removes the signature', (await P()).signature === '')
  await go('#/candidates'); await text('Admission Profiles'); await click('button', 'Delete Asha Patil'); await text('They have a login'); ck('delete warns about the login', true); await click('dialog button', 'Cancel')
  const kv = `new Promise(r=>{const o=indexedDB.open('admission-profile',1);o.onsuccess=()=>{const q=o.result.transaction('kv').objectStore('kv').count();q.onsuccess=()=>r(q.result)}})`
  const before = await js(kv); await js(`[...document.querySelectorAll('button')].find(b=>b.innerText.includes('Admin')&&b.querySelector('.rounded-full'))?.click()`); await click('button', 'Log'); await sleep(1200)
  ck('admin logout removes the stored profiles', before === 1 && (await js(kv)) === 0, before)
} catch (e) { bad++; console.log('FAIL', e.message); await shot('fail').catch(() => {}) }
console.log('page errors:', errs.length ? [...new Set(errs)].join('\n') : 'none')
chrome.kill(); await sleep(500); fs.rmSync(prof, { recursive: true, force: true }); server.close(); process.exit(bad ? 1 : 0)

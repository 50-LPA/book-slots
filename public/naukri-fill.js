// Runs in the Naukri tab opened from the resume page (src/profile/NaukriFill.jsx), started by the "Fill Naukri" bookmark,
// which gets this code from that app tab. Naukri is shown in a frame of its own tab, so this keeps running through login and
// page reloads: it logs in, checks it is the right candidate, then fills and saves the chosen sections one form at a time.
// A form saves itself only when every field went in; else it stays open for the admin. The password is never stored.
(() => {
  const APP = window.__naukriFillApp, HOST = 'https://www.naukri.com', PROFILE = '/mnjuser/profile';
  if (location.origin !== HOST || !window.opener || !APP) return alert('Open Naukri with "Fill Naukri" on the resume page, then click the bookmark in that tab.');
  document.getElementById('bs-naukri-fill')?.remove();
  document.getElementById('bs-naukri-frame')?.remove();
  const frame = document.createElement('iframe');
  frame.id = 'bs-naukri-frame';
  frame.title = 'Naukri';
  frame.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;border:0;background:#fff;z-index:2147483646';
  const W = () => frame.contentWindow, D = () => frame.contentDocument ?? document.implementation.createHTMLDocument(); // changes on every page load

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const until = async (fn, ms = 5000) => { for (const end = Date.now() + ms; ;) { const v = fn(); if (v) return v; if (Date.now() > end) return null; await sleep(80); } };
  const squash = (s) => String(s ?? '').replace(/\s+/g, ' ').trim().toLowerCase();
  // Same skill or name in spite of case, spacing, dots and versions: "Python 3" = "Python", "FastAPI" = "Fast API". Keeps + and #.
  const key = (s) => squash(s).replace(/\s\d+(\.\d+)*\+?$/, '').replace(/[^\p{L}\p{N}+#]/gu, '');
  // One skill under several names: "Lambda" = "AWS Lambda", "SQS" = "Amazon Sqs", "REST" = "Rest APIs".
  const ALIAS = { restapi: 'rest', restapis: 'rest', restfulapi: 'rest', restfulapis: 'rest', djangoframework: 'django', djangorestapi: 'djangorestframework', rabitmq: 'rabbitmq', postgres: 'postgresql', reactjs: 'react', nodejs: 'node' };
  const skill = (s) => { const k = key(s).replace(/^(aws|amazon)(?=.)/, ''); return ALIAS[k] ?? k; };
  const shown = (e) => !!e && e.getClientRects().length > 0;
  const byId = (id) => [...D().querySelectorAll(`[id="${id}"]`)].find(shown);
  const press = (e) => { for (const t of ['mousedown', 'mouseup']) e.dispatchEvent(new (W().MouseEvent)(t, { bubbles: true, cancelable: true, view: W() })); e.click(); };
  const put = (e, value) => { // React only notices a value set through the native setter
    Object.getOwnPropertyDescriptor(e.tagName === 'TEXTAREA' ? W().HTMLTextAreaElement.prototype : W().HTMLInputElement.prototype, 'value').set.call(e, value);
    e.dispatchEvent(new (W().Event)('input', { bubbles: true }));
  };
  const type = (e, value) => {
    e.focus(); put(e, value);
    e.dispatchEvent(new (W().Event)('change', { bubbles: true }));
  };
  const saveButton = () => [...D().querySelectorAll('button')].find((b) => shown(b) && squash(b.textContent) === 'save');

  async function pick(f) {
    const input = await until(() => byId(`${f.id}For`), 3000);
    if (!input) throw new Error('not on this form');
    if (squash(input.value) === squash(f.value)) return '';
    const items = () => [...D().querySelectorAll(`[id="ul_${f.id}"] li`)].filter(shown);
    for (let go = 0; go < 3; go++) { // the list sometimes closes while the form redraws
      input.focus(); press(input);
      const all = await until(() => items().length && items(), 2000);
      if (!all) continue;
      const v = squash(f.value), text = (o) => squash(o.textContent);
      const o = all.find((x) => text(x) === v) ?? all.find((x) => text(x).replace(/ (years?|months?)$/, '') === v || text(x) === v.padStart(2, '0')) ??
        all.find((x) => text(x).startsWith(`${v} `) || (/^[a-z]{3}$/.test(v) && text(x).startsWith(v)));
      if (!o) { input.blur(); throw new Error(`"${f.value}" is not offered`); }
      const want = text(o);
      press(o.querySelector('a') ?? o);
      if (await until(() => squash(byId(`${f.id}For`)?.value) === want, 1000)) return '';
    }
    throw new Error('the list did not take the choice');
  }
  const wrapOf = (input) => input.closest('.suggest') ?? input.parentElement.parentElement;
  let offered = []; // what Naukri suggested last, for the note
  async function choose(input, value, same = key) { // types and clicks the matching suggestion; false = none matches
    const text = value.replace(/\s\d+(\.\d+)*\+?$/, '');
    press(input); type(input, ''); await sleep(60);
    for (let n = 1; n <= text.length; n++) { // key by key: Naukri asks for suggestions on real key codes only
      const code = text[n - 1].toUpperCase().charCodeAt(0), o = { bubbles: true, key: text[n - 1], keyCode: code, which: code };
      input.dispatchEvent(new (W().KeyboardEvent)('keydown', o)); put(input, text.slice(0, n)); input.dispatchEvent(new (W().KeyboardEvent)('keyup', o));
      await sleep(25);
    }
    const items = () => [...wrapOf(input).querySelectorAll('li')].filter(shown);
    const o = await until(() => items().find((x) => key(x.textContent) === key(value)) ?? items().find((x) => same(x.textContent) === same(value)), 2000);
    offered = items().slice(0, 3).map((x) => x.textContent.trim());
    if (o) { press(o.querySelector('a, div, span') ?? o); await sleep(150); }
    return !!o;
  }
  const fill = {
    pick,
    async text(f) {
      const e = await until(() => byId(f.id), 3000);
      if (!e) throw new Error('not on this form');
      const old = e.value.trim();
      if (f.onlyIfEmpty && old) return { info: 'kept the text already on the profile' };
      type(e, String(f.value)); await sleep(100);
      const bare = (s) => squash(s).replace(/,/g, '');
      if (bare(e.value) === bare(f.value)) return e.tagName === 'TEXTAREA' && old && squash(old) !== squash(f.value) ? { info: `text before this: ${old}` } : ''; // saved automatically, so show what it replaced
      if (/^\d+\.\d+$/.test(f.value) && e.value && String(f.value).startsWith(e.value)) return { info: `${e.value} (Naukri takes one decimal)` };
      return `Naukri kept "${e.value.slice(0, 40)}" (${e.value.length} of ${String(f.value).length} characters)`;
    },
    async radio(f) {
      const e = await until(() => D().getElementById(f.id), 3000);
      if (!e) throw new Error('not on this form');
      if (!e.checked) (D().querySelector(`label[for="${f.id}"]`) ?? e).click();
      if (!(await until(() => D().getElementById(f.id)?.checked, 1500))) throw new Error('not selected');
      return '';
    },
    async suggest(f) {
      const e = await until(() => byId(f.id), 3000);
      if (!e) throw new Error('not on this form');
      const old = e.value;
      if (key(old) === key(f.value) || await choose(e, f.value)) return '';
      const hint = offered.length ? ` (it offers ${offered.join(', ')})` : '';
      if (old) { // keep what the profile already has rather than replace it with a name Naukri doesn't know
        if (!(await choose(e, old))) type(e, old);
        e.blur();
        return { info: `kept "${old}", Naukri doesn't list "${f.value}"` };
      }
      e.blur(); // not a click outside: that would close Naukri's form
      return `typed "${f.value}", Naukri has no exact match${hint}`;
    },
    async chips(f) {
      const input = await until(() => byId(f.id), 3000);
      if (!input) throw new Error('not on this form');
      const chips = () => [...wrapOf(input).querySelectorAll('.chip')], nameOf = (c) => c.getAttribute('title') || c.textContent;
      const has = (v) => chips().some((c) => skill(nameOf(c)) === skill(v));
      const missing = [], full = [], removed = [];
      // The same skill listed twice only uses up Naukri's 250 characters: keep the first.
      for (const c of chips()) {
        const twin = chips().find((x) => skill(nameOf(x)) === skill(nameOf(c)));
        if (!c.isConnected || twin === c) continue;
        const name = nameOf(c), n = chips().length;
        press(c.querySelector('[aria-label^="Remove"]') ?? c.lastElementChild);
        if (await until(() => chips().length < n, 1000)) removed.push(name);
      }
      for (const v of f.value) {
        if (has(v)) continue;
        // Naukri shortens the box to the room that is left.
        const room = () => input.maxLength < 0 || input.maxLength >= v.replace(/\s\d+(\.\d+)*\+?$/, '').length;
        if (!room()) full.push(v);
        else if (!(await choose(input, v, skill))) missing.push(v);
        else if (!(await until(() => has(v), 1000))) full.push(v);
      }
      type(input, ''); input.blur();
      return { info: [removed.length && `duplicates removed: ${removed.join(', ')}`, full.length && `Naukri's limit for this field is reached, not added: ${full.join(', ')}`,
        missing.length && `not in Naukri's list: ${missing.join(', ')}`].filter(Boolean).join('. ') };
    },
    async languages(f) {
      const boxes = () => [...D().querySelectorAll('input[id^="pd-language-"]')].filter(shown);
      await until(() => boxes().length, 3000);
      const failed = [];
      for (const v of f.value) {
        if (boxes().some((b) => squash(b.value) === squash(v))) continue;
        let box = boxes().find((b) => !b.value);
        if (!box) {
          const n = boxes().length;
          const more = [...D().querySelectorAll('a, button, span, div')].filter((e) => shown(e) && !e.children.length).find((e) => /^add (another|more|a)? ?language/i.test(e.textContent.trim()));
          if (more) { press(more); await until(() => boxes().length > n, 2000); }
          box = boxes().find((b) => !b.value);
        }
        try { if (!box) throw new Error(); await pick({ id: box.id.replace(/For$/, ''), value: v }); } catch { failed.push(v); }
      }
      return failed.length ? `add by hand: ${failed.join(', ')}` : '';
    },
  };

  // Opens the form of one row: the pencil of the row that shows a `match` text, else the section's Add link.
  async function openForm(section, row) {
    const root = D().getElementById(section);
    if (!root) throw new Error('this section is not on the page');
    root.scrollIntoView({ block: 'center' });
    const icons = await until(() => { const l = [...root.querySelectorAll('[class*="edit-icon"]')].filter(shown); return l.length && l; }, 3000) || [];
    const rowOf = (icon) => { let n = icon; while (n.parentElement && n.parentElement !== root && n.parentElement.querySelectorAll('[class*="edit-icon"]').length === 1) n = n.parentElement; return squash(n.textContent).replace(/\s*-\s*/g, '-'); };
    const adds = [...root.querySelectorAll('a, button, span, div')].filter((e) => shown(e) && !e.children.length);
    const add = adds.find((e) => squash(e.textContent) === squash(row.add)) ?? (row.add ? null : adds.find((e) => /^add\b/i.test(e.textContent.trim())));
    const hit = row.add ? row.match.map((m) => icons.find((i) => rowOf(i).includes(squash(m)))).find(Boolean) : icons[0];
    if (!hit && !add) throw new Error('no edit or add button found');
    press(hit ?? add);
    if (!(await until(saveButton, 8000))) throw new Error("the form didn't open");
    await sleep(400);
    return hit ? 'editing the saved entry' : 'new entry';
  }

  /* ---------- login ---------- */
  const loginForm = () => shown(D().getElementById('usernameField')) && D().getElementById('passwordField');
  const onProfile = () => D().querySelector('#resumeHeadline [class*="edit-icon"]');
  const load = async (path) => { // resolves once the new page has replaced the old one
    const old = frame.contentDocument;
    frame.src = path;
    await until(() => frame.contentDocument && frame.contentDocument !== old && frame.contentDocument.URL !== 'about:blank', 20000);
  };
  const button = (name) => [...D().querySelectorAll('button')].find((b) => shown(b) && squash(b.textContent) === name);
  async function login(auth) {
    await sleep(500); // let the page attach its handlers
    if (auth.user && auth.pass) {
      type(D().getElementById('usernameField'), auth.user);
      type(D().getElementById('passwordField'), auth.pass);
      auth.pass = '';
      press(button('login'));
      say('Logging in…');
      if (await until(() => !/^\/nlogin/.test(W().location.pathname), 12000)) return true;
    }
    say('Finish logging in here (wrong password, OTP or captcha). The rest continues by itself.', 'bad');
    return until(() => !/^\/nlogin/.test(W().location.pathname), 6e5);
  }
  async function logout() {
    const menu = await until(() => D().querySelector('.nI-gNb-drawer__icon'), 5000);
    if (menu) press(menu);
    const link = await until(() => D().querySelector('[data-type="logoutLink"]'), 5000);
    if (!link) return false;
    const page = D();
    press(link);
    await until(() => D() !== page, 10000);
    return true;
  }

  /* ---------- panel ---------- */
  const host = document.createElement('div');
  host.id = 'bs-naukri-fill';
  host.style.cssText = 'position:fixed;left:16px;bottom:16px;z-index:2147483647';
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `<style>
    .p{width:330px;max-height:75vh;overflow:auto;background:#fff;color:#1f2937;border:1px solid #d1d5db;border-radius:14px;box-shadow:0 10px 30px #0003;padding:14px;font:14px/1.4 Lato,system-ui,sans-serif}
    h2{margin:0;font-size:15px}.s{border-top:1px solid #e5e7eb;padding:9px 0}.r{display:flex;justify-content:space-between;align-items:center;gap:8px;margin:3px 0}
    button{border:0;border-radius:99px;background:#0369a1;color:#fff;font:inherit;font-weight:700;padding:4px 14px;cursor:pointer}button:disabled{background:#9ca3af;cursor:default}
    .open{width:250px;max-height:45vh;font-size:12px}.open .s:not(.now),.open .now>:not(.on),.open .l>button{display:none}
    .x{background:none;color:#4b5563}small{display:block;color:#4b5563}.done,.warn{border:4px solid #059669;box-shadow:0 0 0 6px #05966940,0 10px 30px #0004}.done .m,.warn .m{margin:8px 0;padding:12px;border-radius:10px;background:#047857;color:#fff;font-size:18px;font-weight:700;text-align:center}.warn{border-color:#d97706;box-shadow:0 0 0 6px #d9770640,0 10px 30px #0004}.warn .m{background:#b45309;font-size:16px}.ok{color:#047857}.bad{color:#b91c1c}</style>
    <div class="p" role="region" aria-label="Fill Naukri profile"><div class="r"><h2></h2><button class="x" aria-label="Close">✕</button></div><div class="m" role="status" aria-live="polite">Getting the candidate…</div><div class="l"></div></div>`;
  const $ = (q) => root.querySelector(q);
  $('h2').textContent = 'Fill Naukri profile';
  $('.x').onclick = () => { host.remove(); frame.remove(); document.documentElement.style.overflow = ''; };
  document.body.append(frame, host);
  document.documentElement.style.overflow = 'hidden'; // only the frame scrolls
  const say = (text, cls = '') => { $('.m').textContent = text; $('.m').className = `m ${cls}`; };
  const finish = (cls) => { $('.p').classList.remove('done', 'warn'); if (cls) { $('.p').classList.add(cls); $('.p').scrollTop = 0; } }; // big result banner
  const line = (parent, text, cls = '') => { const e = document.createElement('small'); e.textContent = text; e.className = cls; parent.append(e); };

  // Small panel while a form is open, so the form can be read in full.
  const compact = async () => { $('.p').classList.add('open'); await until(() => !saveButton() || !host.isConnected, 36e5); $('.p').classList.remove('open'); };
  // Naukri's own messages under the fields it refused.
  const why = () => {
    const texts = [...D().querySelectorAll('.profileFormField.err')].filter(shown).map((f) => [...f.querySelectorAll('*')].filter((e) => shown(e) && !e.children.length && e.textContent.trim()).at(-1)?.textContent.trim().replace(/\.$/, ''));
    const list = [...new Set(texts.filter(Boolean))];
    return list.length ? ` (${list.join('; ')})` : '';
  };
  const lock = (on) => root.querySelectorAll('.l button').forEach((b) => { b.disabled = on; });
  async function run(section, row, box) {
    if (saveButton()) return !!say('Save or cancel the form that is open first.', 'bad');
    lock(true);
    let result = ''; // '' = not opened, 'saved', or 'manual' = left to the admin
    finish('');
    root.querySelectorAll('.now, .on').forEach((e) => e.classList.remove('now', 'on'));
    box.classList.add('on'); box.parentElement.classList.add('now');
    box.textContent = '';
    say(`Filling ${section.label}…`);
    try {
      line(box, await openForm(section.key, row));
      result = 'manual';
      compact();
      let failed = 0;
      for (const f of row.fields) {
        const label = f.label ?? f.id.replace(/^.*-/, '').replace(/([A-Z])/g, ' $1').toLowerCase();
        try { const note = await fill[f.kind](f); if (note?.info) line(box, `✓ ${label}. ${note.info[0].toUpperCase()}${note.info.slice(1)}`); else if (note && typeof note === 'string') line(box, `${label}: ${note}`, 'bad'); else line(box, `✓ ${label}`, 'ok'); }
        catch (e) { failed++; line(box, `${label}: ${e.message}`, 'bad'); }
      }
      if (failed) say(`${section.label}: ${failed} field${failed > 1 ? 's' : ''} didn't go in. Complete the form and click Naukri's Save, or Cancel to skip it.`, 'bad');
      else {
        say(`Saving ${section.label}…`);
        const b = saveButton();
        if (b) press(b);
        if (await until(() => !saveButton(), 12000)) { line(box, '✓ saved', 'ok'); result = 'saved'; }
        else say(`${section.label}: Naukri didn't accept the form${why()}. Correct it and click Save, or Cancel to skip it.`, 'bad');
      }
      await until(() => !saveButton() || !host.isConnected, 36e5);
      await sleep(1200); // Naukri redraws the section after a save
    } catch (e) { line(box, e.message, 'bad'); say(`${section.label} was not filled.`, 'bad'); }
    lock(false);
    return result;
  }

  let started = false, busy = false;
  window.addEventListener('message', async (e) => {
    if (e.origin !== APP || e.source !== window.opener || e.data?.type !== 'naukri-fill:data' || !host.isConnected) return;
    if (busy) return window.opener.postMessage({ type: 'naukri-fill:busy' }, APP);
    window.opener.postMessage({ type: 'naukri-fill:accepted' }, APP);
    started = busy = true;
    try { await fillAll(e.data); } finally { busy = false; }
  });
  async function fillAll({ name, mobile, email, sections, auth }) { // also runs again, in the same tab, for later changes to the resume
    $('.l').textContent = '';
    finish('');
    $('h2').textContent = name;
    // Right account? The page must show this candidate's mobile (and email when the resume has one).
    const need = [mobile, squash(email)].filter(Boolean);
    const isTheirs = () => need.every((n) => squash(D().body?.innerText).includes(n));
    const enter = async () => { // → true on a loaded profile page
      await load(PROFILE);
      const at = await until(() => (loginForm() ? 'login' : onProfile() ? 'profile' : null), 25000);
      if (at !== 'login') return !!at;
      if (!(await login(auth))) return false;
      if (!(await until(onProfile, 8000))) await load(PROFILE);
      return !!(await until(onProfile, 25000));
    };
    say('Opening the profile…');
    const canLogin = !!(auth.user && auth.pass);
    let ok = await enter();
    if (ok && mobile && !(await until(isTheirs, 10000)) && canLogin && auth.pass) { // someone else is still logged in
      say('Another account is logged in. Switching…');
      ok = (await logout()) && (await enter());
    }
    auth.pass = '';
    if (!ok) return say("Naukri's profile page didn't open. Click the bookmark again.", 'bad');
    if (!mobile || !(await until(isTheirs, 10000))) return say(`Stopped: this Naukri account doesn't show ${need.join(' and ') || 'a mobile number'}. Nothing was changed.`, 'bad');

    const steps = [], all = document.createElement('button');
    all.textContent = 'Fill complete profile';
    all.onclick = async () => {
      busy = true;
      const left = []; // forms this didn't save itself
      for (const [s, row, box] of steps) {
        if (!host.isConnected) return;
        if ((await run(s, row, box)) !== 'saved' || box.querySelector('.bad')) left.push(s.rows.length > 1 ? `${s.label} (${row.title})` : s.label);
      }
      lock(false);
      busy = false;
      say(left.length ? `Finished. Please check: ${left.join(', ')}` : '✓ Successfully finished');
      finish(left.length ? 'warn' : 'done');
    };
    $('.l').append(all);
    for (const s of sections) {
      const el = document.createElement('div'); el.className = 's';
      const h = document.createElement('b'); h.textContent = s.label; el.append(h);
      for (const row of s.rows) {
        const r = document.createElement('div'), t = document.createElement('span'), b = document.createElement('button'), box = document.createElement('div');
        r.className = 'r'; t.textContent = row.title; b.textContent = 'Fill'; b.setAttribute('aria-label', `Fill ${s.label}: ${row.title}`);
        b.onclick = async () => { busy = true; await run(s, row, box); busy = false; };
        steps.push([s, row, box]);
        r.append(t, b); el.append(r, box);
      }
      s.notes.forEach((n) => line(el, n));
      $('.l').append(el);
    }
    await all.onclick();
  }
  window.opener.postMessage({ type: 'naukri-fill:ready' }, APP);
  setTimeout(() => { if (!started) say('No answer from the resume page. Keep that tab open on the candidate and click "Fill Naukri" again.', 'bad'); }, 5000);
})();

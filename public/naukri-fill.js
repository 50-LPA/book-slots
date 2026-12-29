// Runs on www.naukri.com when the admin clicks the "Fill Naukri" bookmark (made in Admission Profile, src/profile/NaukriFill.jsx).
// Gets the candidate from the app tab that opened this one, and fills one section's form at a time. It never clicks Save.
(() => {
  const APP = new URL(document.currentScript.src).origin, HOST = 'https://www.naukri.com';
  if (location.origin !== HOST) return alert('Click this bookmark in the Naukri tab opened from Admission Profile.');
  if (!/^\/mnjuser\/profile/.test(location.pathname)) return alert('Log in as the candidate and open their Naukri profile page, then click the bookmark again.');
  if (!window.opener) return alert('Open Naukri with the "Open Naukri" button in Admission Profile, then click the bookmark in that tab.');
  document.getElementById('bs-naukri-fill')?.remove();

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const until = async (fn, ms = 5000) => { for (const end = Date.now() + ms; ;) { const v = fn(); if (v) return v; if (Date.now() > end) return null; await sleep(80); } };
  const squash = (s) => String(s ?? '').replace(/\s+/g, ' ').trim().toLowerCase();
  // Same skill or name in spite of case, spacing, dots and versions: "Python 3" = "Python", "FastAPI" = "Fast API". Keeps + and #.
  const key = (s) => squash(s).replace(/\s\d+(\.\d+)*\+?$/, '').replace(/[^\p{L}\p{N}+#]/gu, '');
  const shown = (e) => !!e && e.getClientRects().length > 0;
  const byId = (id) => [...document.querySelectorAll(`[id="${id}"]`)].find(shown);
  const press = (e) => { for (const t of ['mousedown', 'mouseup']) e.dispatchEvent(new MouseEvent(t, { bubbles: true, cancelable: true, view: window })); e.click(); };
  const put = (e, value) => { // React only notices a value set through the native setter
    Object.getOwnPropertyDescriptor(e.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype, 'value').set.call(e, value);
    e.dispatchEvent(new Event('input', { bubbles: true }));
  };
  const type = (e, value) => {
    e.focus(); put(e, value);
    e.dispatchEvent(new Event('change', { bubbles: true }));
  };
  const saveButton = () => [...document.querySelectorAll('button')].find((b) => shown(b) && squash(b.textContent) === 'save');

  async function pick(f) {
    const input = await until(() => byId(`${f.id}For`), 3000);
    if (!input) throw new Error('not on this form');
    if (squash(input.value) === squash(f.value)) return '';
    const items = () => [...document.querySelectorAll(`[id="ul_${f.id}"] li`)].filter(shown);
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
  async function choose(input, value) { // types and clicks the matching suggestion; false = none matches
    const text = value.replace(/\s\d+(\.\d+)*\+?$/, '');
    press(input); type(input, ''); await sleep(60);
    for (let n = 1; n <= text.length; n++) { // key by key: Naukri asks for suggestions on real key codes only
      const code = text[n - 1].toUpperCase().charCodeAt(0), o = { bubbles: true, key: text[n - 1], keyCode: code, which: code };
      input.dispatchEvent(new KeyboardEvent('keydown', o)); put(input, text.slice(0, n)); input.dispatchEvent(new KeyboardEvent('keyup', o));
      await sleep(25);
    }
    const items = () => [...wrapOf(input).querySelectorAll('li')].filter(shown);
    const o = await until(() => items().find((x) => key(x.textContent) === key(value)), 2000);
    offered = items().slice(0, 3).map((x) => x.textContent.trim());
    if (o) { press(o.querySelector('a, div, span') ?? o); await sleep(150); }
    return !!o;
  }
  const fill = {
    pick,
    async text(f) {
      const e = await until(() => byId(f.id), 3000);
      if (!e) throw new Error('not on this form');
      type(e, String(f.value)); await sleep(100);
      const bare = (s) => squash(s).replace(/,/g, '');
      return bare(e.value) === bare(f.value) ? '' : `Naukri kept "${e.value.slice(0, 40)}" (${e.value.length} of ${String(f.value).length} characters)`;
    },
    async radio(f) {
      const e = await until(() => document.getElementById(f.id), 3000);
      if (!e) throw new Error('not on this form');
      if (!e.checked) (document.querySelector(`label[for="${f.id}"]`) ?? e).click();
      if (!(await until(() => document.getElementById(f.id)?.checked, 1500))) throw new Error('not selected');
      return '';
    },
    async suggest(f) {
      const e = await until(() => byId(f.id), 3000);
      if (!e) throw new Error('not on this form');
      if (key(e.value) === key(f.value) || await choose(e, f.value)) return '';
      e.blur(); // not a click outside: that would close Naukri's form
      return `typed "${f.value}", Naukri has no exact match${offered.length ? ` (it offers ${offered.join(', ')})` : ''}. Check it`;
    },
    async chips(f) {
      const input = await until(() => byId(f.id), 3000);
      if (!input) throw new Error('not on this form');
      const has = (v) => [...wrapOf(input).querySelectorAll('.chip')].some((c) => key(c.getAttribute('title') || c.textContent) === key(v));
      const missing = [], full = [];
      for (const v of f.value) {
        if (has(v)) continue;
        // Naukri caps the total length of the field and shortens the box to the room that is left.
        const room = () => input.maxLength >= 0 && input.maxLength < v.replace(/\s\d+(\.\d+)*\+?$/, '').length;
        if (room()) full.push(v);
        else if (!(await choose(input, v))) missing.push(v);
        else if (!(await until(() => has(v), 1000))) full.push(v);
      }
      type(input, ''); input.blur();
      return [missing.length && `not in Naukri's list: ${missing.join(', ')}`, full.length && `Naukri did not add these (the field is probably full, remove some first): ${full.join(', ')}`].filter(Boolean).join('. ');
    },
    async languages(f) {
      const boxes = () => [...document.querySelectorAll('input[id^="pd-language-"]')].filter(shown);
      await until(() => boxes().length, 3000);
      const failed = [];
      for (const v of f.value) {
        if (boxes().some((b) => squash(b.value) === squash(v))) continue;
        let box = boxes().find((b) => !b.value);
        if (!box) {
          const n = boxes().length;
          const more = [...document.querySelectorAll('a, button, span, div')].filter((e) => shown(e) && !e.children.length).find((e) => /^add (another|more|a)? ?language/i.test(e.textContent.trim()));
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
    const root = document.getElementById(section);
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
    .x{background:none;color:#4b5563}small{display:block;color:#4b5563}.ok{color:#047857}.bad{color:#b91c1c}</style>
    <div class="p" role="region" aria-label="Fill Naukri profile"><div class="r"><h2></h2><button class="x" aria-label="Close">✕</button></div><div class="m" role="status" aria-live="polite">Getting the candidate…</div><div class="l"></div></div>`;
  const $ = (q) => root.querySelector(q);
  $('h2').textContent = 'Fill Naukri profile';
  $('.x').onclick = () => host.remove();
  document.body.append(host);
  const say = (text, cls = '') => { $('.m').textContent = text; $('.m').className = `m ${cls}`; };
  const line = (parent, text, cls = '') => { const e = document.createElement('small'); e.textContent = text; e.className = cls; parent.append(e); };

  // Small panel while a form is open, so the form can be read in full.
  const compact = async () => { $('.p').classList.add('open'); await until(() => !saveButton() || !host.isConnected, 36e5); $('.p').classList.remove('open'); };
  const lock = (on) => root.querySelectorAll('.l button').forEach((b) => { b.disabled = on; });
  async function run(section, row, box) {
    if (saveButton()) return !!say('Save or cancel the form that is open first.', 'bad');
    lock(true);
    let opened = false;
    root.querySelectorAll('.now, .on').forEach((e) => e.classList.remove('now', 'on'));
    box.classList.add('on'); box.parentElement.classList.add('now');
    box.textContent = '';
    say(`Filling ${section.label}…`);
    try {
      line(box, await openForm(section.key, row));
      opened = true;
      compact();
      let todo = 0;
      for (const f of row.fields) {
        const label = f.label ?? f.id.replace(/^.*-/, '').replace(/([A-Z])/g, ' $1').toLowerCase();
        try { const note = await fill[f.kind](f); if (note) { todo++; line(box, `${label}: ${note}`, 'bad'); } else line(box, `✓ ${label}`, 'ok'); }
        catch (e) { todo++; line(box, `${label}: ${e.message}`, 'bad'); }
      }
      say(`${section.label}: check the form${todo ? `, finish ${todo} by hand,` : ''} then click Naukri's Save.`);
    } catch (e) { line(box, e.message, 'bad'); say(`${section.label} was not filled.`, 'bad'); }
    lock(false);
    return opened;
  }

  let started = false;
  window.addEventListener('message', async (e) => {
    if (e.origin !== APP || e.source !== window.opener || e.data?.type !== 'naukri-fill:data' || started || !host.isConnected) return;
    started = true;
    const { name, mobile, email, sections } = e.data;
    $('h2').textContent = name;
    // Right account? The page must show this candidate's mobile (and email when the resume has one).
    const need = [mobile, squash(email)].filter(Boolean);
    const page = () => squash(document.getElementById('root')?.innerText ?? document.body.innerText);
    if (!mobile || !(await until(() => need.every((n) => page().includes(n)), 10000))) return say(`Stopped: this Naukri account doesn't show ${need.join(' and ') || 'a mobile number'}. Log in as ${name}.`, 'bad');
    say('Fill one section, check it, click Naukri\'s Save, then go on to the next.');
    const steps = [], all = document.createElement('button');
    all.textContent = 'Fill complete profile';
    // One form at a time: the next one opens only after the admin saves (or cancels) the current one.
    all.onclick = async () => {
      let skipped = 0;
      for (const [i, [s, row, box]] of steps.entries()) {
        if (!host.isConnected) return;
        if (!(await run(s, row, box))) { if (saveButton()) return; skipped++; continue; }
        lock(true);
        $('.m').textContent += ` (${i + 1} of ${steps.length}; the next form opens after that, Cancel skips this one)`;
        while (saveButton() && host.isConnected) await sleep(300);
        await sleep(1200); // Naukri redraws the section after a save
      }
      lock(false);
      say(`All forms done${skipped ? `, ${skipped} could not be opened (see below)` : ''}.`, skipped ? 'bad' : 'ok');
    };
    $('.l').append(all);
    for (const s of sections) {
      const el = document.createElement('div'); el.className = 's';
      const h = document.createElement('b'); h.textContent = s.label; el.append(h);
      for (const row of s.rows) {
        const r = document.createElement('div'), t = document.createElement('span'), b = document.createElement('button'), box = document.createElement('div');
        r.className = 'r'; t.textContent = row.title; b.textContent = 'Fill'; b.setAttribute('aria-label', `Fill ${s.label}: ${row.title}`);
        b.onclick = () => run(s, row, box);
        steps.push([s, row, box]);
        r.append(t, b); el.append(r, box);
      }
      s.notes.forEach((n) => line(el, n));
      $('.l').append(el);
    }
  });
  window.opener.postMessage({ type: 'naukri-fill:ready' }, APP);
  setTimeout(() => { if (!started) say('No answer from Admission Profile. Keep that tab open on the candidate and click "Open Naukri" again.', 'bad'); }, 5000);
})();

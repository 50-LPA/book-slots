// Candidate record + resume → what to fill in each Naukri profile section. Pure data: it is sent to the Naukri tab, where
// public/naukri-fill.js types it into the forms. Nothing is saved until the admin clicks Naukri's own Save.
import { MON, POINTS, datesProblem, dobIso, emailProblem, lines, parseMonthYear, parseScore, phoneProblem, readyLines, readyProjects, splitList, ACHIEVEMENTS, CONTRIBUTIONS, READY_PROJECTS, RESPONSIBILITIES, techDuties } from './resume.js'

const same = (s) => String(s ?? '').replace(/\s+/g, ' ').trim().toLowerCase()
const isPresent = (v) => /^\s*present\s*$/i.test(v ?? '')
const my = (v) => parseMonthYear(v ?? '') ?? { m: '', y: '' }
const filled = (fields) => fields.filter((f) => f.value !== '' && f.value != null && f.value.length !== 0)

// Work text that is still the app's ready-made wording, not the candidate's own: never sent to a public profile.
function stockLines(tech) {
  return new Set([...readyProjects(tech).flatMap((p) => lines(p.bullets)), ...techDuties(tech),
    ...readyLines([...RESPONSIBILITIES, ...CONTRIBUTIONS, ...ACHIEVEMENTS], tech)].map(same))
}

// → [{ key (Naukri section id), label, rows: [{ title, match, add, fields }], notes }]
// match = texts that identify an existing row to edit; no match → "Add". Field kinds: text, pick, suggest, radio, chips, languages.
export function naukriPlan(c, r) {
  const tech = r.tech ?? c.tech ?? []
  const stock = stockLines(tech)
  const own = (text) => lines(text).filter((l) => !stock.has(same(l)))
  const skills = [...new Set((r.skills ?? []).flatMap((s) => splitList(s.items)))]
  const period = (id, start, end) => [
    { kind: 'pick', id: `${id}-startYear`, value: my(start).y }, { kind: 'pick', id: `${id}-startMonth`, value: my(start).m },
    ...(isPresent(end) ? [] : [{ kind: 'pick', id: `${id}-endYear`, value: my(end).y }, { kind: 'pick', id: `${id}-endMonth`, value: my(end).m }]),
  ]
  const out = []
  const section = (key, label, rows, notes = []) => out.push({ key, label, rows: rows.map((x) => ({ match: [], ...x, fields: filled(x.fields) })).filter((x) => x.fields.length), notes })

  section('resumeHeadline', 'Resume headline', [{ title: 'Headline', fields: [{ kind: 'text', id: 'FIELD_GPT_TEXTAREA_EDIT', label: 'Headline', value: [r.designation, ...skills.slice(0, 8)].filter(Boolean).join(' | ') }] }])
  section('keySkills', 'Key skills', [{ title: 'Skills', fields: [{ kind: 'chips', id: 'FIELD_PROFILE_KEY_SKILLS', label: 'Skills', value: skills }] }])

  const jobNotes = []
  section('employment', 'Employment', (r.experience ?? []).filter((e) => e.company?.trim()).map((e) => {
    const now = isPresent(e.end), text = own(e.bullets)
    if (text.length < lines(e.bullets).length) jobNotes.push(`${e.company}: ready-made duty lines left out. Write the candidate's own work in the resume.`)
    // Nothing of their own yet: only the facts already in the record, no invented duties.
    const facts = text.length ? text : [`${e.role || 'Worked'} at ${e.company}${e.start ? `, ${e.start} to ${e.end || 'date not given'}` : ''}.`]
    return { title: e.company, match: [e.company], add: 'Add employment', fields: [
      { kind: 'radio', id: `FIELD_CURRENT_EMPLOYMENT-${now ? 'yes' : 'no'}`, label: 'Current job', value: true },
      ...(now ? [{ kind: 'pick', id: 'exp-years-droope', label: 'Total years', value: String(c.expYears ?? '') }, { kind: 'pick', id: 'exp-months-droope', label: 'Total months', value: String(c.expMonths ?? '') }] : []),
      { kind: 'suggest', id: 'FIELD_SUGGESTER_CURRENT_COMPANY_NAME', label: 'Company', value: e.company },
      { kind: 'suggest', id: 'FIELD_SUGGESTER_CURRENT_JOB_TITLE', label: 'Designation', value: e.role },
      ...period('FIELD-PROFILE-DURATION', e.start, e.end),
      ...(now ? [{ kind: 'text', id: 'totalAbsCtc_id', label: 'Annual salary', value: String(c.ctc ?? '') }] : []),
      { kind: 'text', id: 'FIELD_GPT_TEXTAREA_EDIT', label: 'Job profile', value: facts.join('\n'), onlyIfEmpty: !text.length },
    ] }
  }), jobNotes)

  const projectNotes = [], readyNames = new Set(READY_PROJECTS.map((p) => same(p.name)))
  section('projects', 'Projects', (r.projects ?? []).filter((p) => p.name?.trim()).flatMap((p) => {
    // No description: use the project's own "Key: value" lines (technology, role, domain).
    const text = own(lines(p.bullets).length ? p.bullets : p.stack)
    if (!text.length || (!lines(p.bullets).length && readyNames.has(same(p.name)))) { projectNotes.push(`${p.name}: left out, it has no description of the candidate's own work. Add one in the resume.`); return [] }
    const client = lines(p.stack).find((l) => /^client\s*:/i.test(l))?.replace(/^client\s*:\s*/i, '') ?? ''
    if (!client) projectNotes.push(`${p.name}: Naukri needs a client. Add a "Client: name" line to this project in the resume, or type it when the form pauses.`)
    return [{ title: p.name, match: [p.name], add: 'Add project', fields: [
      { kind: 'text', id: 'FIELD_INPUT_PROJECT_TITLE', label: 'Title', value: p.name },
      { kind: 'suggest', id: 'FIELD_SUGGESTER_CLIENT', label: 'Client', value: client },
      { kind: 'radio', id: `FIELD_RADIO_BUTTONS_PROJECT_STATUS-${isPresent(p.end) ? 'inProgress' : 'finished'}`, label: 'Status', value: true },
      ...period('FIELD-PROFILE-DURATION-PROJECTDURATION', p.start, p.end),
      { kind: 'text', id: 'FIELD_GPT_TEXTAREA_EDIT', label: 'Details', value: text.join('\n') },
    ] }]
  }), projectNotes)

  const school = (e) => /^(10th|12th|hsc|ssc)$/i.test(e.degree?.trim() ?? '')
  const eduNotes = []
  section('education', 'Education', (r.education ?? []).filter((e) => e.degree?.trim()).flatMap((e) => {
    if (school(e)) { eduNotes.push(`${e.degree}: if it isn't on Naukri yet, add it by hand (board and medium are needed).`); return [] }
    const { n, unit } = parseScore(e.score ?? '') ?? {}, { y } = my(e.year)
    const level = /^(m\.|mca|mcs|mba|pg)/i.test(e.degree) ? 'Masters/Post-Graduation' : 'Graduation/Diploma'
    eduNotes.push(`${e.degree}: course and specialization are not changed; choose them by hand if empty.`)
    return [{ title: e.degree, match: [e.institute, y && `-${y}`].filter(Boolean), add: 'Add education', fields: [
      { kind: 'pick', id: 'highest-education', label: 'Education', value: level },
      { kind: 'suggest', id: 'FIELD_SUGGESTER_UNIVERSITY_INSTITUTE', label: 'University', value: e.institute },
      { kind: 'pick', id: 'FIELD-COURSE-DURATION-COURSE-DURATION-endYear', label: 'Ending year', value: y },
      { kind: 'pick', id: 'FIELD-DROPDOWN-GRADING-SYSTEM', label: 'Grading', value: n ? (unit === '%' ? '% Marks' : unit === 'CGPA' ? 'Scale 10' : '') : '' },
      { kind: 'text', id: 'FIELD_INPUT_MARKS', label: 'Marks', value: n },
    ] }]
  }), eduNotes)

  section('profileSummary', 'Profile summary', [{ title: 'Summary', fields: [{ kind: 'text', id: 'FIELD_GPT_TEXTAREA_EDIT', label: 'Summary', value: (r.summary ?? []).map((x) => x.trim()).filter(Boolean).join('\n') }] }])
  section('careerProfile', 'Career profile', [{ title: 'Preferences', fields: [{ kind: 'chips', id: 'FIELD_PREFERRED_JOB_ROLE', label: 'Preferred role', value: r.designation ? [r.designation] : [] }] }],
    ['Industry, department, preferred location and salary: not changed; ask the candidate if empty.'])
  const [y, m, d] = dobIso(r.dob).split('-')
  section('personalDetails', 'Personal details', [{ title: 'Personal', fields: [
    { kind: 'pick', id: 'date', label: 'Birth date', value: d ? String(Number(d)) : '' }, { kind: 'pick', id: 'month', label: 'Birth month', value: m ? MON[m - 1] : '' }, { kind: 'pick', id: 'year', label: 'Birth year', value: y },
    { kind: 'text', id: 'FIELD_INPUT_HOMETOWN', label: 'Hometown', value: r.hometown },
  ] }])
  section('languages', 'Languages', [{ title: 'Languages', fields: [{ kind: 'languages', id: 'pd-language', label: 'Languages', value: splitList(r.languages) }] }], ['Set proficiency by hand for any language that gets added.'])
  section('itskills', 'IT skills', [], ['Fill by hand: the record has no version, last used or experience per skill.'])
  section('resume', 'Resume file', [], ["Upload the PDF by hand with Naukri's Update button."])
  return out
}

// What is still missing before Naukri can be filled → { profile: [], resume: [] } (both empty = complete);
// items are { text, at }, at = the section to open: data-at in ProfileForm.jsx, rb-<at> in ResumeEditor.jsx.
// Not asked for: spouse/sibling number, advance, phase, hometown, achievements, hobbies, strengths, marital status (optional
// or not for everyone); a fresher (0 experience) needs no company or CTC, but then at least one project.
export function naukriMissing(c, r) {
  const has = (v) => !!String(v ?? '').trim()
  const list = (pairs) => pairs.filter(([ok]) => !ok).map(([, text, at]) => ({ text, at }))
  const works = Number(c.expYears || 0) + Number(c.expMonths || 0) > 0
  const jobs = (r.experience ?? []).filter((e) => has(e.company) || has(e.role)), projects = (r.projects ?? []).filter((p) => has(p.name))
  const edu = (r.education ?? []).filter((e) => has(e.degree) || has(e.institute))
  const dated = (x) => has(x.start) && has(x.end) && !datesProblem(x.start, x.end)
  return {
    profile: list([
      [has(c.name), 'Name', 'details'], [has(c.phone) && !phoneProblem(c.phone), 'Mobile', 'details'], [(c.visitDates ?? []).some(has), 'Visit date', 'details'],
      [has(c.reference), 'Reference', 'details'], [has(c.parentsNo) && has(c.parentsRel), 'Parents number and relation', 'details'], [c.tech?.length, 'Technology', 'tech'],
      [(c.passOuts ?? []).some((p) => p.type && has(p.date)) || has(c.passOut), 'Pass-out', 'career'],
      [!works || ((c.companies ?? []).length && c.companies.every((x) => has(x.name) && has(x.from) && (x.present || has(x.to)))), 'Companies with dates', 'career'],
      [has(c.expYears) || has(c.expMonths), 'Total experience', 'experience'], [!works || has(c.ctc), 'CTC', 'experience'], [has(c.signature), 'Signature', 'signature'],
    ]),
    resume: list([
      [has(r.name), 'Name', 'header'], [has(r.designation), 'Designation', 'header'], [has(r.phone) && !phoneProblem(r.phone), 'Phone', 'header'], [has(r.email) && !emailProblem(r.email), 'Email', 'header'],
      [(r.summary ?? []).filter(has).length >= POINTS.summary.required, `Summary: at least ${POINTS.summary.required} points`, 'summary'], [(r.skills ?? []).some((s) => has(s.items)), 'Skills', 'skills'],
      [works ? jobs.length : jobs.length || projects.length, works ? 'Work experience' : 'At least one project', works ? 'experience' : 'projects'],
      ...jobs.map((e) => [has(e.company) && has(e.role) && dated(e) && has(e.bullets), `${e.company || e.role}: company, role, dates and responsibilities`, 'experience']),
      ...projects.map((p) => [dated(p) && (has(p.bullets) || has(p.stack)) && /^\s*client\s*:\s*\S/im.test(p.stack ?? ''), `${p.name}: dates, details and a "Client: name" line`, 'projects']),
      [edu.length, 'Education', 'education'], ...edu.map((e) => [has(e.degree) && has(e.institute) && has(e.year) && has(e.score), `${e.degree || e.institute}: degree, institute, year and score`, 'education']),
      [has(dobIso(r.dob)), 'Date of birth', 'personal'], [has(r.location), 'Current location', 'personal'], [has(r.languages), 'Languages', 'personal'],
    ]),
  }
}

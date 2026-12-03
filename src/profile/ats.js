// ATS-style resume score (0–100), computed live from the editor's data. Each check: { label, got, max, tip, at, fix }
// (`at` = editor section to jump to; fix(d, { tech, months }) = the resume with that check fixed from the stack's ready
// content, or d unchanged when only the candidate can fill it: phone, email, degree…). Pure: no network, no reads.
// ponytail: keyword/verb checks are heuristics, not a real ATS parser; add job-description matching if candidates paste JDs.
import {
  COMMON_STACK_KEYS, CONTRIBUTIONS, RESPONSIBILITIES, SUMMARY_LINES, adysunDates, appendLine, datesProblem, designationFor, emailProblem,
  experienceLine, lines, phoneProblem, readyLines, readyProjects, splitList, stackLine, techDuties, techSkills, techSummary,
} from './resume.js'

const VERBS = new Set(('achieved analyzed architected automated built collaborated configured coordinated created debugged deployed designed developed '
  + 'drove enhanced established executed implemented improved integrated introduced launched led maintained managed mentored migrated '
  + 'modernized monitored optimized orchestrated owned participated performed planned reduced refactored resolved reviewed scaled '
  + 'streamlined supported tested trained wrote worked delivered handled prepared contributed ensured identified increased').split(' '))
const actionVerb = (l) => { const w = l.split(/\s+/)[0].toLowerCase().replace(/[^a-z]/g, ''); return VERBS.has(w) || /ed$/.test(w) }
const NUMBER = /\d/
const PRONOUN = /\b(i|me|my|mine)\b/i
const SINGLE_COLUMN = ['classic', 'minimal']

const part = (max, ratio) => Math.round(max * Math.max(0, Math.min(1, ratio)))

/* ---------- fixes ---------- */
const lc = (s) => String(s ?? '').trim().toLowerCase()
// Appends up to `n` lines of `pool` that `text` doesn't have yet.
const addLines = (text, pool, n) => pool.filter((l) => !lines(text).includes(l)).slice(0, Math.max(0, n)).reduce(appendLine, text ?? '')
const editAt = (arr, i, f) => arr.map((x, j) => (j === i ? f(x) : x))
const real = (arr, key) => arr.map((x, i) => [x, i]).filter(([x]) => x[key[0]] || x[key[1]])
const quantified = (pool) => pool.filter((l) => NUMBER.test(l))
// "API development" → "Worked on API development"; lines already led by a verb stay.
const verbFirst = (text) => lines(text).map((l) => (actionVerb(l) ? l : `Worked on ${/^[A-Z]{2}/.test(l) ? l : l[0].toLowerCase() + l.slice(1)}`)).join('\n')

const FIX = {
  contact: (d) => (!d.location.trim() && d.hometown.trim() ? { ...d, location: d.hometown } : d),
  title: (d, { tech }) => ({ ...d, designation: d.designation.trim() || designationFor(tech) }),
  summary: (d, { tech, months }) => {
    const have = d.summary.filter((x) => x.trim())
    const pool = [experienceLine(d.designation, months), ...techSummary(tech), ...readyLines(SUMMARY_LINES, tech)].filter((l) => l && !have.includes(l))
    return { ...d, summary: [...have, ...pool.slice(0, Math.max(3 - have.length, have.some((x) => NUMBER.test(x)) ? 0 : 1))] }
  },
  skills: (d, { tech }) => ({ ...d, skills: [...d.skills.filter((s) => s.cat || s.items), ...techSkills(tech).filter((g) => !d.skills.some((s) => lc(s.cat) === lc(g.cat)))] }),
  // The stack's duties name its skills; projects get its contributions when the latest job already has them all.
  backed: (d, { tech }) => {
    const [job] = real(d.experience, ['company', 'role'])
    const next = job ? { ...d, experience: editAt(d.experience, job[1], (e) => ({ ...e, bullets: addLines(e.bullets, techDuties(tech), 4) })) } : d
    const [proj] = real(d.projects, ['name', 'name'])
    return JSON.stringify(next) !== JSON.stringify(d) || !proj ? next
      : { ...d, projects: editAt(d.projects, proj[1], (p) => ({ ...p, bullets: addLines(p.bullets, readyLines(CONTRIBUTIONS, tech), 2) })) }
  },
  jobs: (d) => ({ ...d, experience: d.experience.map((e) => (e.company && !e.role?.trim() ? { ...e, role: d.designation } : e)) }),
  bullets: (d, { tech }) => {
    const generic = readyLines(RESPONSIBILITIES, tech)
    return { ...d, experience: d.experience.map((e, i) => (!(e.company || e.role) ? e
      : { ...e, bullets: addLines(e.bullets, [...(i ? [] : techDuties(tech)), ...generic.slice(i * 3), ...generic], 3 - lines(e.bullets).length) })) }
  },
  verbs: (d) => ({ ...d, experience: d.experience.map((e) => ({ ...e, bullets: verbFirst(e.bullets) })), projects: d.projects.map((p) => ({ ...p, bullets: verbFirst(p.bullets) })) }),
  numbers: (d, { tech }) => {
    const have = [...d.experience, ...d.projects].flatMap((x) => lines(x.bullets)).filter((l) => NUMBER.test(l)).length
    const [job] = real(d.experience, ['company', 'role']), [proj] = real(d.projects, ['name', 'name'])
    if (job) return { ...d, experience: editAt(d.experience, job[1], (e) => ({ ...e, bullets: addLines(e.bullets, quantified([...techDuties(tech), ...readyLines(RESPONSIBILITIES, tech)]), 3 - have) })) }
    if (proj) return { ...d, projects: editAt(d.projects, proj[1], (p) => ({ ...p, bullets: addLines(p.bullets, quantified(readyLines(CONTRIBUTIONS, tech)), 3 - have) })) }
    return d
  },
  projects: (d, { tech }) => {
    const have = d.projects.filter((p) => p.name)
    const stack = COMMON_STACK_KEYS.map((k) => stackLine(k, d)).filter((l) => l.split(':')[1]?.trim()).join('\n')
    const fixed = d.projects.map((p) => (!p.name ? p : {
      ...p, stack: lines(p.stack).length ? p.stack : stack,
      bullets: addLines(p.bullets, readyLines(CONTRIBUTIONS, tech), 2 - lines(p.bullets).length),
    }))
    const extra = readyProjects(tech, adysunDates(d)).filter((p) => !have.some((x) => lc(x.name) === lc(p.name))).slice(0, Math.max(0, 2 - have.length))
    return { ...d, projects: [...fixed, ...extra] }
  },
  // One click hides the least important visible section; the score updates once the preview re-measures.
  length: (d) => {
    const k = ['about', 'achievements', 'personal'].find((x) => !d.hiddenSections.includes(x))
    return k ? { ...d, hiddenSections: [...d.hiddenSections, k] } : d
  },
  layout: (d) => ({ ...d, template: 'classic' }),
}
// A check whose section is hidden counts as missing: fixing it shows the section again.
const unhide = (fix, at) => (d, ctx) => fix({ ...d, hiddenSections: d.hiddenSections.filter((k) => k !== at) }, ctx)

// d: normalized resume · pages: rendered page count (0 = not measured yet)
export function atsScore(d, pages = 0) {
  const shown = (k) => !d.hiddenSections.includes(k)
  const jobs = shown('experience') ? d.experience.filter((e) => e.company || e.role) : []
  const projects = shown('projects') ? d.projects.filter((p) => p.name) : []
  const edu = shown('education') ? d.education.filter((e) => e.degree || e.institute) : []
  const summary = shown('summary') ? d.summary.map((s) => s.trim()).filter(Boolean) : []
  const groups = shown('skills') ? d.skills.filter((s) => s.cat && s.items?.trim()) : []
  const skills = [...new Set(groups.flatMap((g) => splitList(g.items).map((s) => s.toLowerCase().replace(/\s+\d[\d.+]*$/, ''))))]
  const bullets = [...jobs, ...projects].flatMap((x) => lines(x.bullets))
  const body = [...summary, ...bullets, ...projects.map((p) => p.stack ?? '')].join('\n').toLowerCase()
  const used = skills.filter((s) => body.includes(s))
  const verbs = bullets.filter(actionVerb).length
  const numbers = bullets.filter((l) => NUMBER.test(l)).length
  const completeJobs = jobs.filter((e) => e.company && e.role && e.start && e.end && !datesProblem(e.start, e.end)).length
  const fullJobs = jobs.filter((e) => lines(e.bullets).length >= 3).length
  const fullProjects = projects.filter((p) => lines(p.stack).length && lines(p.bullets).length >= 2).length
  const fullEdu = edu.filter((e) => e.degree && e.institute && e.year).length
  const long = bullets.filter((l) => l.split(/\s+/).length > 35).length
  const firstPerson = [...summary, ...bullets].filter((l) => PRONOUN.test(l)).length

  const checks = [
    { label: 'Contact details', fix: FIX.contact, at: 'header', max: 12, tip: 'Add name, a valid phone, a valid email and your current location.',
      got: (d.name.trim() ? 3 : 0) + (d.phone && !phoneProblem(d.phone) ? 3 : 0) + (d.email && !emailProblem(d.email) ? 3 : 0) + (d.location.trim() ? 3 : 0) },
    { label: 'Job title', fix: FIX.title, at: 'header', max: 3, tip: 'Add a designation under your name: ATS matches it against the job title.', got: d.designation.trim() ? 3 : 0 },
    { label: 'Summary', fix: FIX.summary, at: 'summary', max: 8, tip: 'Write 3–5 summary points with your years of experience and main technologies.',
      got: part(5, summary.length / 3) + (summary.some((s) => NUMBER.test(s)) ? 3 : 0) },
    { label: 'Skills section', fix: FIX.skills, at: 'skills', max: 12, tip: 'Add at least 3 skill groups and 12+ specific skills (languages, frameworks, databases, tools).',
      got: part(5, groups.length / 3) + part(7, skills.length / 12) },
    { label: 'Skills backed by experience', fix: FIX.backed, at: 'experience', max: 10, tip: 'Mention your listed skills inside job and project points: ATS ranks skills higher when they appear in context.',
      got: part(10, skills.length ? used.length / Math.min(8, skills.length) : 0) },
    { label: 'Work experience', fix: FIX.jobs, at: 'experience', max: 12, tip: 'Give every job a company, role, From and To dates.',
      got: jobs.length ? part(12, completeJobs / jobs.length) : 0 },
    { label: 'Responsibilities', fix: FIX.bullets, at: 'experience', max: 6, tip: 'Give each job at least 3 responsibility points.', got: jobs.length ? part(6, fullJobs / jobs.length) : 0 },
    { label: 'Action verbs', fix: FIX.verbs, at: 'experience', max: 6, tip: 'Start points with action verbs: Developed, Built, Led, Optimized, Implemented…',
      got: bullets.length ? part(6, verbs / bullets.length / 0.8) : 0 },
    { label: 'Measurable results', fix: FIX.numbers, at: 'experience', max: 8, tip: 'Add numbers to at least 3 points: "Reduced API response time by 40%", "Served 10k users".',
      got: part(8, numbers / 3) },
    { label: 'Projects', fix: FIX.projects, at: 'projects', max: 8, tip: 'Add at least 2 projects, each with tech details and 2+ contribution points.',
      got: part(4, projects.length / 2) + (projects.length ? part(4, fullProjects / projects.length) : 0) },
    { label: 'Education', at: 'education', max: 6, tip: 'Add your degree with university and passing year.', got: edu.length ? part(6, fullEdu / edu.length) : 0 },
    { label: 'Length', fix: FIX.length, at: null, max: 4, tip: 'Keep the resume to 1–2 pages: hide or shorten less relevant sections.', got: pages > 2 ? 0 : 4 },
    { label: 'ATS-friendly layout', fix: FIX.layout, at: null, max: 3, tip: 'Use the Classic or Minimal template: two-column layouts can be read out of order by ATS.',
      got: SINGLE_COLUMN.includes(d.template) ? 3 : 1 },
    { label: 'Writing style', at: 'experience', max: 2, tip: 'Avoid "I/my" and keep each point under 35 words.', got: firstPerson || long ? (firstPerson && long ? 0 : 1) : 2 },
  ]
  for (const c of checks) if (c.fix && c.at) c.fix = unhide(c.fix, c.at)
  return { score: checks.reduce((n, c) => n + c.got, 0), checks }
}

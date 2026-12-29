import test from 'node:test'
import assert from 'node:assert/strict'
import { naukriPlan } from './naukri.js'
import { readyProjects } from './resume.js'

const c = { expYears: '1', expMonths: '2', ctc: '300000' }
const [ready] = readyProjects(['Python'])
const r = {
  designation: 'Python Developer', tech: ['Python'], summary: ['One.', ''], skills: [{ cat: 'A', items: 'Python 3, SQL' }, { cat: 'B', items: 'SQL' }],
  experience: [{ company: 'Now Ltd', role: 'Dev', start: 'Nov 2025', end: 'Present', bullets: 'Wrote unit tests with Pytest, raising code coverage to 80%.\nOwn work' },
    { company: 'Old Ltd', role: 'Intern', start: 'Jan 2025', end: 'Mar 2025', bullets: '' }],
  projects: [ready, { name: 'Mine', start: 'Jan 2025', end: 'Mar 2025', bullets: 'Own line' }],
  education: [{ degree: 'HSC', year: 'Apr 2022', score: '63%' }, { degree: 'BCA', institute: 'SPPU', year: 'May 2025', score: '8.61 CGPA' }],
  dob: '4th Oct 2004', hometown: '', languages: 'English, Hindi',
}
const plan = naukriPlan(c, r)
const sec = (key) => plan.find((s) => s.key === key)
const val = (key, row, id) => sec(key).rows[row].fields.find((f) => f.id === id)?.value

test('record values land in the right Naukri fields', () => {
  assert.deepEqual(val('keySkills', 0, 'FIELD_PROFILE_KEY_SKILLS'), ['Python 3', 'SQL'])
  assert.equal(val('employment', 0, 'FIELD-PROFILE-DURATION-endYear'), undefined)
  assert.equal(val('employment', 1, 'FIELD-PROFILE-DURATION-endMonth'), 'Mar')
  assert.equal(val('employment', 1, 'totalAbsCtc_id'), undefined)
  assert.equal(val('education', 0, 'FIELD_INPUT_MARKS'), '8.61')
  assert.deepEqual(['date', 'month', 'year'].map((id) => val('personalDetails', 0, id)), ['4', 'Oct', '2004'])
})
test('ready-made work text never goes to Naukri', () => {
  assert.deepEqual(sec('projects').rows.map((x) => x.title), ['Mine'])
  assert.equal(val('employment', 0, 'FIELD_GPT_TEXTAREA_EDIT'), 'Own work')
  assert.equal(sec('projects').notes.length, 1)
})
test('several companies and projects each get a row; missing text uses only recorded facts', () => {
  assert.deepEqual(sec('employment').rows.map((x) => x.title), ['Now Ltd', 'Old Ltd'])
  assert.equal(val('employment', 1, 'FIELD_GPT_TEXTAREA_EDIT'), 'Intern at Old Ltd, Jan 2025 to Mar 2025.')
  assert.equal(val('employment', 1, 'FIELD_SUGGESTER_CURRENT_COMPANY_NAME'), 'Old Ltd')
  const p = naukriPlan(c, { projects: [{ name: 'A', stack: 'Backend: Go\nRole: Dev' }, { name: 'B', bullets: 'Did B' }, { ...ready, bullets: '' }] }).find((s) => s.key === 'projects')
  assert.deepEqual(p.rows.map((x) => [x.title, x.fields.at(-1).value]), [['A', 'Backend: Go\nRole: Dev'], ['B', 'Did B']])
})
test('an almost empty resume still gives a plan', () => assert.equal(naukriPlan({}, {}).length, 11))

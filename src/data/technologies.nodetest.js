// Run: npm run test:profile
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { TECHNOLOGIES, canonicalTech, canonicalTechs, techOf } from './technologies.js'

test('every spelling saved so far maps to one list label', () => {
  // Values found in candidates, HRs, slots and admission profiles (Firestore backup, Nov 2026).
  const seen = { Python: 'Python', 'Data Engg': 'Data Engineering', '.NET': '.NET', 'DevOps (AWS, GCP, AZURE)': 'DevOps', PHP: 'PHP',
    'Tech Supp': 'App Support', BA: 'Business Analyst', Other: 'Other', '.Net': '.NET', 'Data Engineer': 'Data Engineering',
    'App Support': 'App Support', '.Net Developer': '.NET', 'Automation Testing': 'Manual & Automation Testing',
    'Manual Testing': 'Manual & Automation Testing', 'Testing (Auto, Manual)': 'Manual & Automation Testing', 'Business Analyst': 'Business Analyst', 'DevOps(AWS)': 'DevOps',
    '.net Devloper': '.NET', Dotnet: '.NET', 'Busness Analyst': 'Business Analyst', 'DevOps (Azure)': 'DevOps' }
  for (const [raw, label] of Object.entries(seen)) assert.equal(canonicalTech(raw), label, raw)
  // Removed from the list (Java, React.js, AEM…): older records show the name as written.
  for (const raw of ['JAVA', 'ReactJS', 'Node.JS', 'AEM', 'Power BI', 'Cyber Security', 'Data Analyst']) assert.equal(canonicalTech(raw), raw)
  assert.equal(canonicalTech(' Front  end ' ), 'Front end')
  assert.equal(canonicalTech('  '), '')
  for (const t of TECHNOLOGIES) assert.equal(canonicalTech(t), t)
})

test('lists and records read in list order, without repeats', () => {
  assert.deepEqual(canonicalTechs('React Devloper, Python, DevOps (AWS, GCP, AZURE), dotnet, .NET'), ['Python', '.NET', 'DevOps', 'React Devloper'])
  assert.deepEqual(techOf({ technology: '.Net Developer' }), ['.NET'])
  assert.deepEqual(techOf({ technologies: ['PHP'], technology: 'x' }), ['PHP'])
  assert.deepEqual(techOf({ tech: ['BA', 'Tech Supp'] }), ['Business Analyst', 'App Support'])
  assert.deepEqual(techOf(null), [])
})

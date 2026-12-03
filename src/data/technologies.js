// The one technology list: candidate login records, slot booking, HRs, admission profiles, resumes and every filter.
// Add or rename a technology here only. Older spellings already saved in Firestore are mapped through ALIASES when read,
// so filters and matching see one value per technology.
export const TECHNOLOGIES = [
  'Python', '.NET', 'PHP', 'Data Engineering', 'DevOps', 'Manual & Automation Testing', 'Business Analyst', 'App Support', 'Other',
]

// Earlier labels (old candidate list, admission profiles, HR/slot records) → the list's label. Keys: lower case.
const ALIASES = {
  '.net': '.NET', dotnet: '.NET', 'dot net': '.NET', '.net developer': '.NET', '.net devloper': '.NET',
  'data engg': 'Data Engineering', 'data engineer': 'Data Engineering',
  'devops (aws, gcp, azure)': 'DevOps', 'devops (aws)': 'DevOps', 'devops (azure)': 'DevOps', 'devops(aws)': 'DevOps', 'devops(awg)': 'DevOps', 'devops awg': 'DevOps',
  'manual testing': 'Manual & Automation Testing', 'automation testing': 'Manual & Automation Testing', 'testing (auto, manual)': 'Manual & Automation Testing', testing: 'Manual & Automation Testing',
  ba: 'Business Analyst', 'busness analyst': 'Business Analyst',
  'tech supp': 'App Support', 'technical support': 'App Support',
}
const BY_KEY = Object.fromEntries([...TECHNOLOGIES.map((t) => [t.toLowerCase(), t]), ...Object.entries(ALIASES)])

// Any saved spelling → the list's label; a name not in the list (e.g. "Java" on older records) is kept as written; empty → ''.
export function canonicalTech(raw) {
  const s = String(raw ?? '').trim().replace(/\s+/g, ' ')
  return BY_KEY[s.toLowerCase()] ?? s
}

// A list or comma-separated text (commas inside brackets kept: "DevOps (AWS, GCP)") → unique labels in list order, then names not in the list.
export function canonicalTechs(value) {
  const raw = Array.isArray(value) ? value : String(value ?? '').split(/,(?![^(]*\))/)
  const set = new Set(raw.map(canonicalTech).filter(Boolean))
  return [...TECHNOLOGIES.filter((t) => set.has(t)), ...[...set].filter((t) => !TECHNOLOGIES.includes(t))]
}

// A record's technologies, whichever field it was saved in (technologies, technology, tech).
export const techOf = (r) => canonicalTechs(r?.technologies?.length ? r.technologies : r?.technology || r?.tech || [])

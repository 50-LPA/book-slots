# Book Slots: guide for AI sessions

Candidates book interview slots; the admin manages candidates, HRs, slots, admission profiles and resumes.
React 19 (CRA) + Firebase (Auth, Firestore) + 3 Netlify Functions. Setup and scripts: `README.md`.

## Hard limits
- **Firestore is on the free Spark plan, permanently** (50k reads/day; running out takes the app down). No whole-collection reads or long-lived collection listeners. Use the synced device copies (`src/firebase/syncedCollection.js`, `src/profile/data.js`); every write must set `updatedAt: serverTimestamp()` or those copies miss it.
- **Don't open the live site, or a local app on the real `.env`, to test.** Both read production data. Use the emulators (below).
- Never commit `.env*` or `backups/` (personal data).
- Commit, push and deploy only when the user asks.

## Data model
| Collection | Id | Notes |
|---|---|---|
| `admin`, `candidates` | Auth uid | `candidates` = login accounts |
| `admissionProfiles` | auto | main record of a person; linked to the login by `phone` == `candidates.mobile` |
| `resumes` | same id as the profile | |
| `events` | auto | interview slots, linked by `candidateMobile` / `candidateId` |
| `hrs`, `hrIndex/all` | | written only by the `hrs` function |
| `candidateSecrets` | uid or `naukri_<profile id>` | encrypted; only the `admin-auth` function reads it |

The mobile number is the only link between login, profile, resume and slots. Anything that changes a mobile must change all of them.

## Admission profile lock (Dec 2026)
A candidate can use nothing until their admission profile is complete (admin) and signed (candidate).

- **Gate:** `SignatureGate` in `src/Components/CandidateRouteGuard.jsx` shows only `MyAdmissionProfile` until signed, then keeps `admissionId` in the session (`sb_user`). Checked once per login.
- **Complete:** `profileMissing` in `src/profile/options.js`. **`profileComplete` in `firestore.rules` is the same list: change both together.** Required: name, mobile, visit date, reference, parent number + relation, spouse/sibling number + relation, technology, pass-out, experience; with experience also CTC and companies. Advance and email are optional. Naukri autofill uses the same list.
- **Signing:** a candidate signs once and cannot change it. Admin edits remove the signature after a confirmation, except `advanceAmount` and `phase` (`signedPart` in `ProfileForm.jsx`), and the candidate signs again.
- **Booking:** each event carries `admissionId`; rules check that profile is the candidate's own and signed (`signedAdmission`). A refused booking clears `admissionId` and reloads into the gate.
- **Only on screen, not in the rules:** the lock on My HRs, My Resume and feedback.

## Who owns what
- Name, technology and experience belong to the admission profile. `saveCandidate` (`src/profile/data.js`) copies them to the login via `loginFields` (`list.js`). They are read-only in Edit Candidate (when linked) and in the candidate's My Profile; rules block candidates from changing technology/experience.
- Mobile of a login changes only in Candidates → Edit: Auth, candidate, profile and slots together, with Auth put back if the save fails. The profile form refuses it.
- One profile per mobile. Add Candidate needs a Confirmed profile with that mobile.
- **Reference ≠ Referred By.** `reference` (profile) is whoever referred the person; `referredBy` (login) is one of four fixed names used by filters and statistics. Never copy one to the other.
- The resume uses profile data on both sides; its technology stack is chosen in the resume and does not follow later profile changes.
- Technologies: one list with aliases in `src/data/technologies.js`. Write both `technology` (text) and `technologies` (array): readers prefer the array.
- The profile sheet is one A4 page with no spare height. Check it still fits after adding anything.

## Testing
Run these in parallel; each is quick:
- `CI=true npm test`
- `npm run test:profile`
- `npm run build`
- Rules: `firebase emulators:exec --project demo-x --only firestore "node <script>"` with a copy of `firestore.rules`, outside the repo.

Full browser test without production: copy the app outside the repo with a dummy `.env` (`demo-…` project id), connect the Firestore, Firestore Lite and Auth SDKs to the emulators, serve `build/` and the functions from a small Node server, and drive headless Chromium. Those scripts are not in the repo.

In Jest, mock `react-router-dom` with `{ virtual: true }`.

## Run and deploy
- Local: `netlify functions:serve --port 9999`, then `PORT=3001 FUNCTIONS_URL=http://localhost:9999 npm start`. Without `FUNCTIONS_URL`, functions go to the live site. This uses production data.
- Git push does not deploy. Live = `firebase deploy --only firestore:rules`, then `netlify deploy --prod --dir=build` (builds by itself).
- When rules and app change together, deploy or roll back both together. The site before `c58ed9c` cannot book under the current rules.
- Verify through the Netlify API (`netlify api getSite`), not by opening the site.

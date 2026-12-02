import { Reveal } from '../components/Reveal'

const USE_CASES: [string, string, string, string][] = [
  ['UC-01', 'Browse, search and filter items', 'Guest', 'Blank search means no filter; accents are ignored'],
  ['UC-02', 'View item detail and timeline', 'Guest', 'Claimant names are never shown publicly'],
  ['UC-03', 'Claim an item', 'Guest', '3 wrong tries per contact, 15 per item per day'],
  ['UC-04', 'Report a suspicious post', 'Guest', 'At most 5 open reports per item'],
  ['UC-05', 'Register, sign in, sign out', 'Guest, Member', 'Password at least 8 characters, stored as a scrypt hash'],
  ['UC-06', 'Post a found item with photo', 'Member', 'Photo resized in the browser, about 300 KB at most'],
  ['UC-07', 'Edit or delete own post', 'Member', 'A new secret answer requires the contact again'],
  ['UC-08', 'Mark returned or reopen', 'Member', 'Only an open item can be returned, once'],
  ['UC-09', 'See claim attempts and my activity', 'Member', 'Only for posts the member owns'],
  ['UC-10', 'File a lost report and view matches', 'Member', 'Same category, found on or after the loss date'],
  ['UC-11', 'Moderate reported posts', 'Admin', 'Resolve the report or delete the post'],
  ['UC-12', 'Manage member roles', 'Admin', 'An admin cannot change their own role'],
  ['UC-13', 'Statistics and CSV export', 'Admin', 'No contacts in the export; formulas are defused'],
  ['UC-14', 'Confirm hand-over with a pick-up code', 'Member', 'One code per right answer, stored as a hash'],
]

const LANES: [string, string[]][] = [
  ['Finder (member)', ['Find an item', 'Post it with a secret question', '', 'Receive the owner', 'Type the pick-up code']],
  ['System', ['', 'Hash the answer, publish the tag', 'Check answer and limits', 'Reveal contact and issue a code', 'Verify code, close the item']],
  ['Owner (guest)', ['Lose an item', 'Search the shelf', 'Answer the question', 'Collect the item', '']],
]

const MODEL: [string, string[]][] = [
  ['User', ['id', 'name', 'email (unique)', 'passwordHash', 'role']],
  ['FoundItem', ['id', 'title, category', 'foundLocation, foundDate', 'keptAt, finderContact', 'answerHash', 'status, returnedAt', 'ownerId → User']],
  ['ClaimAttempt', ['id', 'foundItemId → FoundItem', 'claimantName, claimantContact', 'success']],
  ['ItemFlag', ['id', 'foundItemId → FoundItem', 'reason', 'resolved']],
  ['ItemPhoto', ['foundItemId → FoundItem (1:1)', 'dataUrl']],
  ['LostReport', ['id', 'ownerId → User', 'title, category', 'lostLocation, lostDate']],
]

const SECURITY = [
  ['Guessing the answer', 'Per-contact and per-item limits; attempts saved before judging, so parallel requests gain nothing'],
  ['Stealing a contact', 'Contact only returned by a right claim; changing the answer needs the owner'],
  ['Changing others’ posts', 'Ownership checked on the server for every write'],
  ['Session theft or forgery', 'Signed, expiring, HttpOnly, SameSite and Secure cookie'],
  ['Leaking secrets', 'Passwords and answers are salted hashes; secrets live in environment variables'],
  ['Spreadsheet injection', 'CSV cells starting with = + - @ are escaped'],
]

export function ProcessPage() {
  return (
    <main className="page doc">
      <Reveal className="doc-head">
        <h1>Process and architecture</h1>
        <p>How the product works, who may do what, and how it is built and verified.</p>
        <nav aria-label="On this page" className="doc-nav">
          {[
            ['usecases', 'Use cases'],
            ['workflow', 'Workflow'],
            ['states', 'Item states'],
            ['architecture', 'Architecture'],
            ['data', 'Data model'],
            ['security', 'Security and quality'],
          ].map(([id, label]) => (
            <button key={id} type="button" className="ghost" onClick={() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })}>
              {label}
            </button>
          ))}
        </nav>
      </Reveal>

      <Reveal>
        <section className="sheet" id="usecases">
          <h2>1. Use cases</h2>
          <p className="muted">Roles are cumulative: a member can do everything a guest can, an admin everything a member can.</p>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Use case</th>
                  <th>Smallest role</th>
                  <th>Business rule</th>
                </tr>
              </thead>
              <tbody>
                {USE_CASES.map(([id, name, actor, rule]) => (
                  <tr key={id}>
                    <td>{id}</td>
                    <td>{name}</td>
                    <td>
                      <span className={`actor actor-${actor.split(',')[0].toLowerCase()}`}>{actor}</span>
                    </td>
                    <td>{rule}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </Reveal>

      <Reveal>
        <section className="sheet" id="workflow">
          <h2>2. Return workflow (swimlanes)</h2>
          <div className="table-scroll">
            <div className="lanes">
              {LANES.map(([lane, steps], row) => (
                <div className="lane" key={lane}>
                  <b>{lane}</b>
                  {steps.map((step, i) =>
                    step ? (
                      <span key={i} className="flow-step" style={{ animationDelay: `${i * 0.18 + row * 0.06}s` }}>
                        <small>{i + 1}</small>
                        {step}
                      </span>
                    ) : (
                      <span key={i} />
                    ),
                  )}
                </div>
              ))}
            </div>
          </div>
          <p className="muted">Exception paths: wrong answer (retry up to the limit), post looks fake (report, admin reviews), hand-over fails (reopen).</p>
        </section>
      </Reveal>

      <Reveal>
        <section className="sheet" id="states">
          <h2>3. Item state diagram</h2>
          <svg viewBox="0 0 720 220" className="diagram" role="img" aria-label="An item goes from Open to Returned, can be reopened, and can be deleted from either state">
            <defs>
              <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M0 0L10 5L0 10z" />
              </marker>
            </defs>
            <circle cx="30" cy="80" r="10" className="start" />
            <path className="edge" d="M42 80H130" markerEnd="url(#arrow)" />
            <text x="86" y="70">post</text>
            <rect x="132" y="50" width="150" height="60" rx="14" className="state state-open" />
            <text x="207" y="86">Open</text>
            <path className="edge" d="M282 66C340 30 400 30 456 66" markerEnd="url(#arrow)" />
            <text x="369" y="30">mark returned</text>
            <rect x="458" y="50" width="150" height="60" rx="14" className="state state-returned" />
            <text x="533" y="86">Returned</text>
            <path className="edge" d="M458 96C400 132 340 132 284 96" markerEnd="url(#arrow)" />
            <text x="369" y="142">reopen</text>
            <path className="edge" d="M207 110C207 190 300 190 340 190" markerEnd="url(#arrow)" />
            <path className="edge" d="M533 110C533 190 440 190 400 190" markerEnd="url(#arrow)" />
            <circle cx="370" cy="190" r="16" className="end-ring" />
            <circle cx="370" cy="190" r="8" className="start" />
            <text x="370" y="218">deleted</text>
          </svg>
        </section>
      </Reveal>

      <Reveal>
        <section className="sheet" id="architecture">
          <h2>4. System architecture</h2>
          <div className="arch">
            {[
              ['Browser', 'React 19 + Vite + TypeScript', 'Hash routing, View Transitions, client-side photo resize'],
              ['Edge', 'Vercel static hosting', 'Serves the built client; rewrites /api/* to one function'],
              ['API', 'Express 5 on a serverless function', 'zod validation, session middleware, role and ownership checks'],
              ['Data', 'Prisma ORM', 'SQLite locally and in tests, PostgreSQL (Neon) in production'],
            ].map(([layer, tech, role], i) => (
              <div className="tier" key={layer} style={{ animationDelay: `${i * 0.15}s` }}>
                <b>{layer}</b>
                <strong>{tech}</strong>
                <span>{role}</span>
              </div>
            ))}
          </div>
          <p className="muted">Delivery: feature branch, pull request, GitHub Actions (lint, type check, unit, API and end-to-end tests), then deploy.</p>
        </section>
      </Reveal>

      <Reveal>
        <section className="sheet" id="data">
          <h2>5. Data model</h2>
          <div className="entities">
            {MODEL.map(([name, fields]) => (
              <div className="entity" key={name}>
                <b>{name}</b>
                <ul>
                  {fields.map((f) => (
                    <li key={f}>{f}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      </Reveal>

      <Reveal>
        <section className="sheet" id="security">
          <h2>6. Security and quality</h2>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Threat</th>
                  <th>Control</th>
                </tr>
              </thead>
              <tbody>
                {SECURITY.map(([threat, control]) => (
                  <tr key={threat}>
                    <td>{threat}</td>
                    <td>{control}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="muted">Known limits: no e-mail verification, no login rate limit, and reports rely on an admin reading the queue.</p>
        </section>
      </Reveal>
    </main>
  )
}

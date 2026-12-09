import { useEffect, useRef, useState } from 'react'
import { listFoundItems, photoUrl } from '../api/foundItems'
import { CategoryIcon } from '../components/CategoryIcon'
import { Hero } from '../components/Hero'
import { Reveal } from '../components/Reveal'
import { TechTicker, TrustLayers, VerifyLab } from '../components/TechSections'
import { CATEGORIES, categoryLabel, type FoundItem, type Stats } from '../types'

const JOURNEY = [
  {
    who: 'Finder',
    title: 'Hand it in',
    text: 'A signed-in student or guard posts the item, where it is kept and one secret question only the owner can answer.',
    detail: 'The answer is normalised, salted and hashed. It is never stored or sent as text.',
  },
  {
    who: 'Owner',
    title: 'Search the shelf',
    text: 'Anyone can browse as a guest, search with or without Vietnamese accents and filter by category.',
    detail: 'A member can also file a lost report and get matching items suggested.',
  },
  {
    who: 'Owner',
    title: 'Prove ownership',
    text: 'Answer the question. A right answer reveals the contact and pick-up place.',
    detail: 'Three tries per contact and fifteen per item per day stop guessing.',
  },
  {
    who: 'Finder',
    title: 'Close the tag',
    text: 'After the hand-over the finder marks the item returned. If it fell through, they reopen it.',
    detail: 'Every step appears on the item timeline and in the security office dashboard.',
  },
]

// The line fills and steps light up as the reader scrolls past them.
function Journey() {
  const ref = useRef<HTMLOListElement>(null)
  const [active, setActive] = useState(0)

  useEffect(() => {
    const list = ref.current
    if (!list || !('IntersectionObserver' in window)) return
    let frame = 0
    const update = () => {
      frame = 0
      const box = list.getBoundingClientRect()
      const progress = Math.min(1, Math.max(0, (window.innerHeight * 0.6 - box.top) / box.height))
      list.style.setProperty('--progress', progress.toFixed(2))
      setActive(Math.min(JOURNEY.length - 1, Math.floor(progress * JOURNEY.length)))
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    // listen to scrolling only while the journey is on screen
    const sight = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        window.addEventListener('scroll', schedule, { passive: true })
        schedule()
      } else window.removeEventListener('scroll', schedule)
    })
    sight.observe(list)
    return () => {
      cancelAnimationFrame(frame)
      sight.disconnect()
      window.removeEventListener('scroll', schedule)
    }
  }, [])

  return (
    <ol className="journey" ref={ref}>
      {JOURNEY.map((step, i) => (
        <li key={step.title} className={i <= active ? 'lit' : ''}>
          <span className="node">{i + 1}</span>
          <Reveal className="journey-card">
            <em>{step.who}</em>
            <h3>{step.title}</h3>
            <p>{step.text}</p>
            <p className="muted">{step.detail}</p>
          </Reveal>
        </li>
      ))}
    </ol>
  )
}

const ROLES = [
  ['Guest', 'No account needed', ['Browse, search and filter', 'Read an item and its timeline', 'Claim by answering the question', 'Report a suspicious post'], '#found', 'Browse as guest'],
  ['Member', 'Free student account', ['Everything a guest can do', 'Post items with a photo', 'Edit, return, reopen and delete own posts', 'See who tried to claim', 'File lost reports and get matches'], '#activity', 'See my activity'],
  ['Admin', 'Security office', ['Manage every item', 'Review reported posts', 'Manage member roles', 'Statistics and CSV export'], '#dashboard', 'Open dashboard'],
] as const

const FAQ = [
  ['Why a question instead of a photo of my ID?', 'A question proves ownership without publishing names, faces or student numbers.'],
  ['Do I need an account to get my item back?', 'No. Claiming is open to guests. Accounts are only for posting and for lost reports.'],
  ['What if I answer wrongly?', 'You have three tries per contact. After that, visit the security office with proof.'],
  ['Is this an official FPT University service?', 'No. It is a student project by Team 7 for the course The Modern AI Software Developer.'],
]

export function HomePage({ stats }: { stats: Stats | null }) {
  const [open, setOpen] = useState<FoundItem[]>([])
  const recent = open.filter((i) => i.hasPhoto).slice(0, 12)

  useEffect(() => {
    listFoundItems({ q: '', category: '', status: 'open' })
      .then(setOpen)
      .catch(() => setOpen([]))
  }, [])

  return (
    <main className="home">
      <Hero stats={stats} onBrowse={() => (location.hash = 'found')} />

      {recent.length > 0 && (
        <section className="marquee" aria-label="Recently handed in">
          <div className="marquee-track">
            {[0, 1].map((copy) =>
              recent.map((item) => (
                <a key={`${copy}-${item.id}`} href={`#item/${item.id}`} aria-hidden={copy === 1} tabIndex={copy === 1 ? -1 : 0}>
                  {item.hasPhoto ? <img src={photoUrl(item)} alt="" loading="lazy" decoding="async" width={60} height={60} /> : <CategoryIcon category={item.category} />}
                  <span>
                    <b>{item.title}</b>
                    <small>{item.foundLocation}</small>
                  </span>
                </a>
              )),
            )}
          </div>
        </section>
      )}

      <VerifyLab />
      <TrustLayers />

      <section className="band">
        <Reveal className="band-head">
          <h2>From lost to returned in four steps</h2>
          <p>One clear process, with a rule behind every step.</p>
        </Reveal>
        <Journey />
      </section>

      <section className="band band-tint">
        <Reveal className="band-head">
          <h2>What did you lose?</h2>
          <p>Jump straight to a shelf.</p>
        </Reveal>
        <div className="shelves">
          {CATEGORIES.map((c, i) => (
            <Reveal key={c.value} delay={i * 60}>
              <a className={`shelf cat-${c.value}`} href={`#found/${c.value}`}>
                <CategoryIcon category={c.value} />
                <b>{categoryLabel(c.value)}</b>
                <small>{open.filter((r) => r.category === c.value).length} waiting</small>
              </a>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="band">
        <Reveal className="band-head">
          <h2>Three roles, clear permissions</h2>
          <p>Start as a guest. Sign in only when you need to.</p>
        </Reveal>
        <div className="roles">
          {ROLES.map(([role, note, abilities, href, action], i) => (
            <Reveal key={role} delay={i * 120}>
              <article className={`role role-${i}`}>
                <h3>{role}</h3>
                <p className="muted">{note}</p>
                <ul>
                  {abilities.map((a) => (
                    <li key={a}>{a}</li>
                  ))}
                </ul>
                <a className="cta" href={href}>
                  {action}
                </a>
              </article>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="band band-dark">
        <Reveal className="band-head">
          <h2>Built to be checked</h2>
          <p>Use cases, workflows, architecture and data model are documented inside the app.</p>
        </Reveal>
        <dl className="proof">
          {[
            ['14', 'use cases specified'],
            ['3', 'roles enforced on the server'],
            ['50+', 'automated tests in CI'],
            ['0', 'plain-text secrets stored'],
          ].map(([n, label], i) => (
            <Reveal key={label} delay={i * 90}>
              <dt>{label}</dt>
              <dd>{n}</dd>
            </Reveal>
          ))}
        </dl>
        <a className="cta cta-light" href="#process">
          Read the process and architecture
        </a>
      </section>

      <TechTicker />

      <section className="band faq">
        <Reveal className="band-head">
          <h2>Questions students ask</h2>
        </Reveal>
        {FAQ.map(([q, a], i) => (
          <Reveal key={q} delay={i * 60}>
            <details>
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          </Reveal>
        ))}
      </section>
    </main>
  )
}

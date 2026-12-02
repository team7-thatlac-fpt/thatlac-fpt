import { useCountUp, useParallax } from '../effects'
import { Constellation } from './Constellation'
import type { Stats } from '../types'

// A campus skyline at dusk, drawn here so every layer can move at its own depth.
function Skyline({ layer, seed, height, trees = false }: { layer: string; seed: number; height: number; trees?: boolean }) {
  const buildings = Array.from({ length: 13 }, (_, i) => {
    const h = height * (0.42 + (((i + seed) * 37) % 58) / 100)
    return { x: i * 114 - 24 + ((i * seed) % 19), w: 70 + (((i + seed) * 23) % 52), h, roof: (i + seed) % 4 }
  })
  return (
    <svg className={`layer ${layer}`} viewBox="0 0 1440 320" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      {buildings.map((b, i) => {
        const top = 320 - b.h
        const columns = Math.floor((b.w - 14) / 18)
        return (
          <g key={i}>
            {b.roof === 1 && <path d={`M${b.x} ${top + 2} L${b.x + b.w / 2} ${top - 24} L${b.x + b.w} ${top + 2} Z`} />}
            {b.roof === 2 && <rect x={b.x + b.w / 2 - 2} y={top - 34} width="4" height="36" />}
            {b.roof === 3 && <path d={`M${b.x + 10} ${top + 2} a${b.w / 2 - 10} 20 0 0 1 ${b.w - 20} 0 Z`} />}
            <rect x={b.x} y={top} width={b.w} height={b.h} rx="2" />
            {Array.from({ length: columns * Math.floor((b.h - 18) / 19) }, (_, w) =>
              (w * 11 + i * 5 + seed) % 4 === 0 ? (
                <rect
                  key={w}
                  className="window"
                  style={{ animationDelay: `${((w + i) % 11) * 0.55}s` }}
                  x={b.x + 10 + (w % columns) * 18}
                  y={top + 12 + Math.floor(w / columns) * 19}
                  width="7"
                  height="10"
                  rx="1"
                />
              ) : null,
            )}
          </g>
        )
      })}
      {trees &&
        Array.from({ length: 46 }, (_, i) => (
          <circle key={i} cx={i * 33 + ((i * 13) % 17)} cy={318 - ((i * 7) % 16)} r={17 + ((i * 11) % 15)} />
        ))}
    </svg>
  )
}

const FLOATING = [
  { src: '/hero/electronics.jpg', label: 'Earbuds', className: 'float-a' },
  { src: '/hero/wallet.jpg', label: 'Wallet', className: 'float-b' },
  { src: '/hero/keys.jpg', label: 'Keys', className: 'float-c' },
]

export function Hero({ stats, onBrowse }: { stats: Stats | null; onBrowse: () => void }) {
  const ref = useParallax<HTMLElement>()
  const open = useCountUp(stats?.open ?? 0)
  const returned = useCountUp(stats?.returned ?? 0)

  return (
    <section className="hero" ref={ref}>
      <div className="layer sky" aria-hidden="true" />
      <div className="layer stars" aria-hidden="true" />
      <div className="layer glow" aria-hidden="true" />
      <div className="layer aurora" aria-hidden="true" />
      <Constellation />
      <Skyline layer="far" seed={3} height={210} />
      <Skyline layer="mid" seed={8} height={170} />
      <Skyline layer="near" seed={5} height={95} trees />

      <div className="hero-content">
        <div className="hero-text">
          <h1>
            Lost it on campus? <span className="shine">Check the shelf.</span>
          </h1>
          <p>Items handed in by students and guards. Answer the finder's question to prove it is yours.</p>
          <div className="actions">
            <button type="button" className="big" onClick={onBrowse}>
              Browse found items
            </button>
            <a className="big-link" href="#lost">
              I lost something
            </a>
          </div>
          {stats && (
            <dl className="tally">
              <div>
                <dt>waiting for an owner</dt>
                <dd>{open}</dd>
              </div>
              <div>
                <dt>already returned</dt>
                <dd>{returned}</dd>
              </div>
            </dl>
          )}
        </div>
        <div className="collage" aria-hidden="true">
          {FLOATING.map((f) => (
            <figure key={f.src} className={f.className}>
              <img src={f.src} alt="" />
              <figcaption>{f.label}</figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  )
}

const STEPS = [
  ['Find it', 'Search by name, place or category. Vietnamese works with or without accents.'],
  ['Prove it', "Answer the finder's question. Only a right answer unlocks their contact."],
  ['Get it back', 'Pick it up at the desk. The finder closes the tag so the shelf stays tidy.'],
]

export function HowItWorks() {
  const ref = useParallax<HTMLElement>()
  return (
    <section className="how" ref={ref} aria-label="How it works">
      <div className="how-rings" aria-hidden="true" />
      <ol>
        {STEPS.map(([title, text], i) => (
          <li key={title}>
            <span>{i + 1}</span>
            <h2>{title}</h2>
            <p>{text}</p>
          </li>
        ))}
      </ol>
    </section>
  )
}

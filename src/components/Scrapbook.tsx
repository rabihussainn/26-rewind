import type { Ref } from 'react'
import { useRecap, useText } from '../store'

export const samples = [
  '1470252649378-9c29740c9fa8', '1511988617509-a57c8a288659', '1490730141103-6cac27aaab94',
  '1517841905240-472988babdf9', '1500530855697-b586d89ba3ee', '1511632765486-a01980e01a18',
].map((id) => `https://images.unsplash.com/photo-${id}?w=500`)

const news = 'the year in review. plans changed, trains were missed, somebody cried in a car and laughed ten minutes later. weather mild, feelings less so. '
const cut = (word: string) => [...word].map((ch, i) => <span key={i} className={`cut c${i % 4}`}>{ch}</span>)

export default function Scrapbook({ ref }: { ref: Ref<HTMLElement> }) {
  const photos = useRecap((s) => s.photos)
  const { name, quote, year } = useText()

  return (
    <article ref={ref} className="poster scrapbook active">
      <div className="newsprint" aria-hidden="true">{news.repeat(14)}</div>
      <div className="photo-grid">
        {samples.map((sample, i) => (
          <div key={sample} className="photo"><img src={photos[i] ?? sample} crossOrigin="anonymous" alt="" /></div>
        ))}
      </div>
      <div className="ransom">
        <div>{cut(year)}</div>
        <div>{cut('RECAP')}</div>
      </div>
      <svg className="camera" viewBox="0 0 100 70" aria-hidden="true">
        <path d="M4 18h22l8-12h30l8 12h24v48H4z" fill="#2a2a2a" stroke="#fff" strokeWidth="4" />
        <path d="M4 26h92v10H4z" fill="#c9c6bd" />
        <circle cx="50" cy="44" r="18" fill="#111" stroke="#c9c6bd" strokeWidth="5" />
        <circle cx="44" cy="38" r="4" fill="#fff" />
      </svg>
      <div className="disco" /><div className="star silver" /><div className="star gold" />
      <div className="note">{quote}<small>{name}</small></div>
    </article>
  )
}

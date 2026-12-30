import { useState, type Ref } from 'react'
import { useRecap, useText } from '../store'
import { samples } from './Scrapbook'

export default function Letter({ ref }: { ref: Ref<HTMLElement> }) {
  const [open, setOpen] = useState(false)
  const { name, quote, year } = useText()
  const photos = useRecap((s) => s.photos)

  return (
    <article ref={ref} className={`poster letter active ${open ? 'open' : ''}`}>
      <div className="sheet">
        <p>dear {year},</p>
        <p>{quote}</p>
        <div className="snaps">
          {samples.slice(0, 3).map((sample, i) => (
            <img key={sample} src={photos[i] || sample} crossOrigin="anonymous" alt="" />
          ))}
        </div>
        <p className="sign">love,<br />{name}</p>
      </div>
      <div className="pocket" />
      <div className="flap" />
      <div className="front-text">open this when {year}<br />is finally over</div>
      <button className="open-letter" onClick={() => setOpen(!open)} aria-expanded={open}>
        <span>{open ? 'put it back' : 'tap to open'}</span>
      </button>
    </article>
  )
}

import { useRecap, type Template } from '../store'

const templates: { id: Template; title: string }[] = [
  { id: 'reel', title: 'the reel' },
  { id: 'scrapbook', title: 'the scrapbook' },
  { id: 'letter', title: 'the letter' },
]
const swatches = { Red: '#f0322b', Pink: '#ff2e74', Purple: '#7b2ff7', Green: '#00945e' }

type Props = { onDownload: () => void; busy: boolean }

export default function Controls({ onDownload, busy }: Props) {
  const { template, name, quote, year, accent, photos, update, setPhotos } = useRecap()

  return (
    <aside className="controls">
      <div className="template-picker">
        {templates.map((t) => (
          <button key={t.id} className={`template-option ${template === t.id ? 'active' : ''}`}
            aria-pressed={template === t.id} onClick={() => update({ template: t.id })}>{t.title}</button>
        ))}
      </div>
      {template !== 'reel' && <>
      <label className="field-label" htmlFor="name">sign it as</label>
      <input id="name" type="text" maxLength={28} value={name} onChange={(e) => update({ name: e.target.value })} />
      <label className="field-label" htmlFor="quote">one line about your year</label>
      <textarea id="quote" rows={3} maxLength={130} value={quote} onChange={(e) => update({ quote: e.target.value })} />
      <div className="field-label">photos <span>up to 6</span></div>
      <label className="upload-box">
        <span>+</span>
        <span>add photos</span>
        <input className="sr-file" type="file" accept="image/*" multiple
          onChange={(e) => { setPhotos([...(e.target.files ?? [])]); e.target.value = '' }} />
      </label>
      <div className="photo-count">
        {photos.length ? `${photos.length} stuck down` : 'these are samples for now'}
      </div>
      </>}
      <label className="field-label" htmlFor="year">year</label>
      <input id="year" type="text" maxLength={4} value={year} onChange={(e) => update({ year: e.target.value })} />
      {template !== 'reel' && <>
      <div className="field-label">ink colour</div>
      <div className="swatches">
        {Object.entries(swatches).map(([label, color]) => (
          <button key={color} aria-label={label} aria-pressed={accent === color}
            className={`swatch ${accent === color ? 'selected' : ''}`}
            style={{ background: color }} onClick={() => update({ accent: color })} />
        ))}
      </div>
      <button className="download-button" onClick={onDownload} disabled={busy}>
        {busy ? 'saving…' : 'save as image'}
      </button>
      </>}
    </aside>
  )
}

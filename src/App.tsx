import {useMonths} from "./months"
import Monthly, {MonthlyVideo} from './components/Monthly'
import { useRef, useState, useSyncExternalStore, type CSSProperties } from 'react'
import { AnimatePresence, MotionConfig, motion } from 'motion/react'
import { toPng } from 'html-to-image'
import Controls, { TemplatePicker } from './components/Controls'
import Letter from './components/Letter'
import Reel, { useReel } from './components/Reel'
import Scrapbook, {resetBook} from './components/Scrapbook'
import { useRecap, useText } from './store'

const phone = window.matchMedia('(max-width: 740px)')
const watchPhone = (notify: () => void) => {
  phone.addEventListener('change', notify)
  return () => phone.removeEventListener('change', notify)
}

export default function App() {
  const compact = useSyncExternalStore(watchPhone, () => phone.matches)
  const template = useRecap((s) => s.template)
  const accent = useRecap((s) => s.accent)
  const reset = useRecap((s) => s.reset)
  const { year } = useText()
  const poster = useRef<HTMLElement>(null)
  const hasPhotos = useMonths(s=>s.albums.some(a=>a.length))
  const [busy, setBusy] = useState(false)

  async function download() {
    const node = poster.current
    if (!node) return
    setBusy(true)
    try {
      await document.fonts.ready
      await Promise.all(Array.from(node.querySelectorAll("img"), img => img.decode()))
      const url = node.querySelector('canvas')?.toDataURL() ?? await toPng(node, {
        pixelRatio: 1080 / node.offsetWidth,
        filter: (el) => !(el instanceof HTMLElement && el.classList.contains('open-letter')),
      })
      const link = document.createElement('a')
      link.href = url
      link.download = `plotwist-${template}-${year}.png`
      link.click()
    } catch {
      alert('The PNG could not be made. Check your connection and try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <MotionConfig reducedMotion="user">
      <div style={{ '--accent': accent } as CSSProperties}>
        <main>
          <nav><strong><span>✿</span> Plotwist</strong>
            <button className="text-button" onClick={() => { if(confirm('Clear your photos and reset the recap?')) {resetBook();reset(); useMonths.getState().clear(); useReel.setState({ photos: [[], [], [], [], [], []] })} }}>
              <svg viewBox="0 0 24 24"><path d="M4 10a8 8 0 1 1 1 7M4 4v6h6"/></svg>Start over</button>
            {template !== 'scrapbook' && template !== 'reel' && (template !== 'monthly' || hasPhotos) && <button className="download-button" disabled={busy} onClick={download}>
              <svg viewBox="0 0 24 24"><path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/></svg>{busy?'Saving…':template==='monthly'?'Save PNG':'Download'}</button>}
          </nav>
          <header className="intro">
            <h1>Year in <em>Review<svg viewBox="0 0 240 18"><path d="M3 15Q109 -4 237 9Q140 4 48 16"/></svg></em></h1>
            <p>Turn your favorite moments into a keepsake.</p>
          </header>
          {compact && <TemplatePicker />}
          <section className={template==="monthly"?"workspace monthly-workspace":"workspace"}>
            <Controls compact={compact} />
            <section className="preview-area">
              <div className="poster-wrap">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div key={template} initial={{ opacity: 0, rotate: -2 }}
                    animate={{ opacity: 1, rotate: 0 }} exit={{ opacity: 0, rotate: 2 }} transition={{ duration: 0.2 }}>
                    {template === 'monthly' ? <Monthly ref={poster}/> : template === 'reel' ? <Reel /> : template === 'scrapbook' ? <Scrapbook /> : <Letter ref={poster} />}
                  </motion.div>
                </AnimatePresence>
              </div>
              {template==="monthly" && <MonthlyVideo/>}
            </section>
          </section>
          <footer>your photos never leave your device.</footer>
        </main>
      </div>
    </MotionConfig>
  )
}

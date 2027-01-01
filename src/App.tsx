import { resetDraft, useDraftStatus } from './drafts'
import {useMonths} from "./months"
import Monthly, {MonthlyVideo} from './components/Monthly'
import { useRef, useState, useSyncExternalStore } from 'react'
import { AnimatePresence, MotionConfig, motion } from 'motion/react'
import Controls, { TemplatePicker } from './components/Controls'
import Reel, { useReel } from './components/Reel'
import Scrapbook, {resetBook} from './components/Scrapbook'
import { useRecap, useText } from './store'

const phone = window.matchMedia('(max-width: 740px)')
const watchPhone = (notify: () => void) => {
  phone.addEventListener('change', notify)
  return () => phone.removeEventListener('change', notify)
}

export default function App() {
  const { message } = useDraftStatus()
  const compact = useSyncExternalStore(watchPhone, () => phone.matches)
  const template = useRecap((s) => s.template)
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
      const url = node.querySelector('canvas')!.toDataURL()
      const link = document.createElement('a')
      link.href = url
      link.download = `26-rewind-${template}-${year}.png`
      link.click()
    } catch {
      alert('The PNG could not be made. Check your connection and try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <MotionConfig reducedMotion="user">
      <div>
        <main>
          <nav><strong><span>✿</span> 26 Rewind</strong>
            <button className="text-button" onClick={() => { if(confirm('Clear your photos and reset the recap?')) {resetDraft(() => {resetBook();reset(); useMonths.getState().clear(); useReel.getState().clear()})} }}>
              <svg viewBox="0 0 24 24"><path d="M4 10a8 8 0 1 1 1 7M4 4v6h6"/></svg>Start over</button>
            {template === 'monthly' && hasPhotos && <button className="download-button" disabled={busy} onClick={download}>
              <svg viewBox="0 0 24 24"><path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/></svg>{busy?'Saving…':'Save PNG'}</button>}
          </nav>
          <header className="intro">
            <h1>Year in <em>Review<svg viewBox="0 0 240 18"><path d="M3 15Q109 -4 237 9Q140 4 48 16"/></svg></em></h1>
            <p>Turn your favorite moments into a keepsake.</p>
            <small role="status">{message}</small>
          </header>
          {compact && <TemplatePicker />}
          <section className={template==="monthly"?"workspace monthly-workspace":"workspace"}>
            <Controls compact={compact} />
            <section className="preview-area">
              <div className="poster-wrap">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div key={template} initial={{ opacity: 0, rotate: -2 }}
                    animate={{ opacity: 1, rotate: 0 }} exit={{ opacity: 0, rotate: 2 }} transition={{ duration: 0.2 }}>
                    {template === 'monthly' ? <Monthly ref={poster}/> : template === 'reel' ? <Reel /> : <Scrapbook />}
                  </motion.div>
                </AnimatePresence>
              </div>
              {template==="monthly" && <MonthlyVideo/>}
            </section>
          </section>
          <footer>
            <p className="credits">made by <a href="https://www.instagram.com/mh.coded/" target="_blank" rel="noreferrer">@mh.coded</a> x <a href="https://www.instagram.com/therabiedit/" target="_blank" rel="noreferrer">@therabiedit</a></p>
            <p>your photos never leave your device.</p>
          </footer>
        </main>
      </div>
    </MotionConfig>
  )
}
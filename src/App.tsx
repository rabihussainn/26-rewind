import { useRef, useState, type CSSProperties } from 'react'
import { AnimatePresence, MotionConfig, motion } from 'motion/react'
import { toPng } from 'html-to-image'
import Controls from './components/Controls'
import Letter from './components/Letter'
import Reel, { useReel } from './components/Reel'
import Scrapbook from './components/Scrapbook'
import { useRecap, useText } from './store'

export default function App() {
  const template = useRecap((s) => s.template)
  const accent = useRecap((s) => s.accent)
  const reset = useRecap((s) => s.reset)
  const { year } = useText()
  const poster = useRef<HTMLElement>(null)
  const [busy, setBusy] = useState(false)

  async function download() {
    const node = poster.current
    if (!node) return
    setBusy(true)
    try {
      const url = await toPng(node, {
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
          <header className="intro">
            <button className="text-button" onClick={() => { reset(); useReel.setState({ photos: [[], [], [], [], [], []] }) }}>start over</button>
            <h1>that was {year}.</h1>
            <p>stick your photos down, or seal it in a letter.</p>
          </header>
          <section className="workspace">
            <Controls onDownload={download} busy={busy} />
            <section className="preview-area">
              <div className="poster-wrap">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div key={template} initial={{ opacity: 0, rotate: -2 }}
                    animate={{ opacity: 1, rotate: 0 }} exit={{ opacity: 0, rotate: 2 }} transition={{ duration: 0.2 }}>
                    {template === 'reel' ? <Reel /> : template === 'scrapbook' ? <Scrapbook ref={poster} /> : <Letter ref={poster} />}
                  </motion.div>
                </AnimatePresence>
              </div>
            </section>
          </section>
          <footer>your photos never leave your device.</footer>
        </main>
      </div>
    </MotionConfig>
  )
}

import { useEffect, useRef, useState } from 'react'
import { create } from 'zustand'
import { useText } from '../store'

const periods = ['jan feb', 'mar apr', 'may jun', 'jul aug', 'sep oct', 'nov dec']
const colors = ['#f0322b', '#ff6fae', '#2450e6', '#ffc400', '#00945e', '#7b2ff7']
const W = 1080, H = 1920
const PER_PHOTO = 0.6 // seconds
const HOLD = 2.5 // finished grid at the end

export const useReel = create<{ photos: HTMLImageElement[][] }>(() => ({ photos: periods.map(() => []) }))

const load = (file: File) => {
  const img = new Image()
  img.src = URL.createObjectURL(file)
  return img.decode().then(() => img)
}

// one entry per photo; a period with no photos gets three colour blocks
const framesFor = (photos: HTMLImageElement[][]) =>
  photos.flatMap((list, p) => (list.length ? list : [null, null, null]).map((img) => ({ img, p })))

function draw(ctx: CanvasRenderingContext2D, t: number, year: string) {
  const frames = framesFor(useReel.getState().photos)
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, W, H)
  ctx.textAlign = 'center'
  ctx.fillStyle = '#171513'
  ctx.font = '700 100px "Bricolage Grotesque"'
  ctx.fillText(`that was ${year}.`, W / 2, 170)

  const now = Math.floor(t / PER_PHOTO)
  const settled: (typeof frames)[number][] = []
  frames.slice(0, now).forEach((f) => (settled[f.p] = f))
  const paint = (f: (typeof frames)[number], k: number) => {
    // k: 0 = big in the middle, 1 = in its grid cell
    const cx = 60 + (f.p % 2) * 500, cy = 260 + Math.floor(f.p / 2) * 540
    const mix = (a: number, b: number) => a + (b - a) * k
    const x = mix(90, cx), y = mix(360, cy), w = mix(900, 460), h = mix(1200, 460)
    if (f.img) {
      const s = Math.max(w / f.img.width, h / f.img.height)
      ctx.drawImage(f.img, (f.img.width - w / s) / 2, (f.img.height - h / s) / 2, w / s, h / s, x, y, w, h)
    } else {
      ctx.fillStyle = colors[f.p]
      ctx.fillRect(x, y, w, h)
    }
    ctx.fillStyle = '#171513'
    ctx.font = `${mix(90, 40)}px "Bricolage Grotesque"`
    ctx.fillText(periods[f.p], x + w / 2, y + h + mix(100, 52))
  }
  settled.forEach((f) => f && paint(f, 1))
  if (frames[now]) {
    // jump between four sizes instead of gliding, for the stop-motion feel
    const step = Math.floor(((t % PER_PHOTO) / PER_PHOTO) * 5)
    paint(frames[now], [0, 0, 0.4, 0.75, 1][step])
  }
}

export default function Reel() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const stop = useRef<() => void>(() => {})
  const photos = useReel((s) => s.photos)
  const { year } = useText()
  const [song, setSong] = useState<File | null>(null)
  const [busy, setBusy] = useState<'' | 'playing' | 'recording'>('')

  const length = () => framesFor(useReel.getState().photos).length * PER_PHOTO + HOLD

  useEffect(() => {
    document.fonts
      .load('700 40px "Bricolage Grotesque"')
      .then(() => document.fonts.load('700 100px "Bricolage Grotesque"'))
      .finally(() => canvas.current && draw(canvas.current.getContext('2d')!, length(), year))
  }, [photos, year])
  useEffect(() => () => stop.current(), [])

  async function run(record: boolean) {
    stop.current()
    const el = canvas.current!
    const ctx = el.getContext('2d')!
    const total = length()
    let raf = 0, cancelled = false
    let audio: AudioContext | undefined
    let recorder: MediaRecorder | undefined
    stop.current = () => {
      cancelled = true
      cancelAnimationFrame(raf)
      if (recorder?.state === 'recording') recorder.stop()
      audio?.close()
      audio = undefined
    }
    setBusy(record ? 'recording' : 'playing')
    try {
      let source: AudioBufferSourceNode | undefined
      let out: MediaStreamAudioDestinationNode | undefined
      if (song) {
        audio = new AudioContext()
        source = audio.createBufferSource()
        source.buffer = await audio.decodeAudioData(await song.arrayBuffer())
        source.loop = true
        source.connect(audio.destination)
        if (record) source.connect((out = audio.createMediaStreamDestination()))
      }
      if (cancelled) return
      draw(ctx, 0, year)
      if (record) {
        const stream = el.captureStream(30)
        out?.stream.getAudioTracks().forEach((track) => stream.addTrack(track))
        const type = MediaRecorder.isTypeSupported('video/mp4') ? 'video/mp4' : 'video/webm'
        const chunks: Blob[] = []
        recorder = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 8_000_000 })
        recorder.ondataavailable = (e) => chunks.push(e.data)
        recorder.onstop = () => {
          if (cancelled) return
          const link = document.createElement('a')
          link.href = URL.createObjectURL(new Blob(chunks, { type }))
          link.download = `plotwist-reel-${year}.${type.split('/')[1]}`
          link.click()
          setTimeout(() => URL.revokeObjectURL(link.href), 1000)
          audio?.close()
          audio = undefined
          setBusy('')
        }
        recorder.start()
      }
      source?.start()
      const start = performance.now()
      const tick = () => {
        const t = (performance.now() - start) / 1000
        draw(ctx, Math.min(t, total), year)
        if (t < total) raf = requestAnimationFrame(tick)
        else if (recorder) recorder.stop()
        else {
          stop.current()
          setBusy('')
        }
      }
      tick()
    } catch {
      stop.current()
      setBusy('')
      alert('That did not work. Try another song file or a different browser.')
    }
  }

  async function add(p: number, files: File[]) {
    const loaded = (await Promise.allSettled(files.map(load))).flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []))
    if (loaded.length) useReel.setState((s) => ({ photos: s.photos.map((list, i) => (i === p ? loaded : list)) }))
  }

  return (
    <div className="reel">
      <canvas ref={canvas} width={W} height={H} />
      <div className="months">
        {periods.map((label, p) => (
          <label key={label} className="upload-box">
            {label} {photos[p].length ? `(${photos[p].length})` : '+'}
            <input className="sr-file" type="file" accept="image/*" multiple disabled={!!busy}
              onChange={(e) => { add(p, [...(e.target.files ?? [])]); e.target.value = '' }} />
          </label>
        ))}
      </div>
      <label className="upload-box">
        {song ? song.name : 'add a song (optional)'}
        <input className="sr-file" type="file" accept="audio/*" disabled={!!busy}
          onChange={(e) => setSong(e.target.files?.[0] ?? null)} />
      </label>
      <button className="download-button" disabled={!!busy} onClick={() => run(false)}>play</button>
      <button className="download-button" disabled={!!busy} onClick={() => run(true)}>
        {busy === 'recording' ? 'recording, keep this tab open…' : 'save video'}
      </button>
    </div>
  )
}

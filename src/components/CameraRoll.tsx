import { useRef, useState } from 'react'
import { anchorDownload } from '../saveFile'
import './cameraRoll.css'

export function pngFile(canvas: HTMLCanvasElement, name: string) {
  return new Promise<File>((resolve, reject) => {
    canvas.toBlob(blob => {
      if (blob) resolve(new File([blob], name, {type: 'image/png'}))
      else reject(new Error('Image conversion failed'))
    }, 'image/png')
  })
}

type Props = {
  label: string
  disabled?: boolean
  media: File | (() => Promise<File[]>)
}

export default function CameraRoll({label, disabled, media}: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [prepared, setPrepared] = useState<File[]>([])
  const canShare = typeof navigator.share === 'function'
  const video = typeof media !== 'function'

  async function share(files: File[], retry = false) {
    const data = {files}
    if (!canShare || (navigator.canShare && !navigator.canShare(data))) {
      if (files.length === 1) {
        setPrepared(files)
        dialog.current?.showModal()
      }
      setMessage(files.length > 1
        ? 'This browser cannot share all five photos. Save one page at a time or download the ZIP.'
        : 'This browser cannot share this file to Photos. Download it and open it in Files to save it to your gallery.')
      return
    }
    try {
      await navigator.share(data)
      dialog.current?.close()
    } catch (error) {
      const name = (error as Error).name
      if (name === 'AbortError') return
      // Some browsers require a new tap after asynchronous PNG encoding.
      if (!retry && name === 'NotAllowedError') {
        setPrepared(files)
        dialog.current?.showModal()
      } else {
        setMessage('Sharing was blocked. Try opening this page in your phone’s browser or use the download option.')
      }
    }
  }

  async function save() {
    setBusy(true)
    setMessage('')
    try {
      if (typeof media !== 'function') await share([media])
      else {
        const files = await media()
        if (!dialog.current) return
        if (navigator.userActivation?.isActive === false && canShare) {
          setPrepared(files)
          dialog.current.showModal()
        } else await share(files)
      }
    } catch {
      setMessage('Could not prepare the file. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return <section className="camera-roll">
    <button type="button" disabled={disabled || busy} onClick={save}>
      {busy ? 'Preparing…' : label}
    </button>
    <small role="status">{message || (canShare
      ? 'In the share menu, choose ' + (video ? 'Save Video.' : 'Save Image or Save Images.')
      : 'Camera Roll requires a browser with file sharing. You can still download here.')}</small>
    <dialog ref={dialog} onClose={() => setPrepared([])}>
      <p>{message || (prepared.length > 1 ? 'Your photos are ready.' : 'Your file is ready.')}</p>
      {!message && <button type="button" onClick={() => {dialog.current?.close(); void share(prepared, true)}}>Open share menu</button>}
      {prepared.length === 1 && <button type="button" onClick={() => anchorDownload(prepared[0], prepared[0].name)}>Download file</button>}
      <button type="button" onClick={() => dialog.current?.close()}>Cancel</button>
    </dialog>
  </section>
}

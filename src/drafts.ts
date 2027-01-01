import { create, type StoreApi } from 'zustand'
import { photoFile, photoUrl, useMonths } from './months'
import { loadClip, loadPhoto, reelFiles, useReel } from './components/Reel'
import { bookFiles, loadBookPhoto, useBook } from './components/Scrapbook'
import type { Photo } from './components/art'

export const useDraftStatus = create(() => ({ message: '' }))
const status = (message: string) => useDraftStatus.setState({ message })
let db: IDBDatabase
const failed = new Set<string>()
let pending = 0

function updateStatus() {
  status(failed.size ? 'Draft could not be saved. Keep this tab open and check browser storage.'
    : pending ? 'Saving draft…' : 'Draft saved in this browser')
}

// Start writes immediately. IndexedDB orders transactions on the same store.
function write(key: string, snapshot: () => unknown) {
  pending++
  updateStatus()
  function finish(ok: boolean) {
    pending--
    if (ok) failed.delete(key)
    else failed.add(key)
    updateStatus()
  }
  try {
    const data = snapshot()
    const tx = db.transaction('drafts', 'readwrite')
    const store = tx.objectStore('drafts')
    if (data === undefined) store.clear()
    else store.put(data, key)
    tx.oncomplete = () => {
      if (data === undefined) failed.clear()
      finish(true)
    }
    tx.onabort = () => finish(false)
  } catch {
    finish(false)
  }
}

let resetting = false
export function resetDraft(reset: () => void) {
  resetting = true
  try { reset() } finally { resetting = false }
  write('reset', () => undefined)
}

function savePhoto(photo: Photo | null) {
  if (!photo) return null
  const { img, ...crop } = photo
  return { ...crop, file: bookFiles.get(img)! }
}
async function restorePhoto(photo: ReturnType<typeof savePhoto>) {
  if (!photo) return null
  const { file, ...crop } = photo
  return { ...crop, img: await loadBookPhoto(file) }
}

async function connect<S, D>(key: string, store: StoreApi<S>,
  snapshot: (state: S) => D, restore: (data: D) => Promise<void>) {
  const data = await new Promise<D | undefined>((resolve, reject) => {
    const request = db.transaction('drafts').objectStore('drafts').get(key)
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
  if (data) await restore(data)
  store.subscribe((state, prev) => {
    if (resetting) return
    // Export progress and transient UI changes don't belong in the draft.
    const ignored = ['progress', 'busy', 'error', 'msg', 'editing', 'selected']
    if ((Object.keys(state as object) as (keyof S)[]).some(k =>
      !ignored.includes(String(k)) && state[k] !== prev[k])) {
      write(key, () => snapshot(state))
    }
  })
}

export async function startDrafts() {
  try {
    db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('rewind-drafts', 1)
      request.onupgradeneeded = () => request.result.createObjectStore('drafts')
      request.onsuccess = () => resolve(request.result)
      request.onerror = request.onblocked = () => reject()
    })
    const results = await Promise.allSettled([
      connect('monthly', useMonths, ({ albums, current, words, texture }) => ({
        current, words, texture, albums: albums.map(list => list.map(photoFile))
      }), async ({ albums, ...settings }) => {
        useMonths.setState({ ...settings, albums: albums.map(list => list.map(photoUrl)) })
      }),
      connect('book', useBook, ({ photos, overlay, busy, msg, selected, editing, ...settings }) => ({
        ...settings, photos: photos.map(savePhoto), overlay: savePhoto(overlay)
      }), async ({ photos, overlay, ...settings }) => {
        const restored = []
        for (const photo of photos) restored.push(await restorePhoto(photo))
        useBook.setState({ ...settings, photos: restored, overlay: await restorePhoto(overlay) })
      }),
      connect('reel', useReel, ({ photos, clips, starts, active, credits, title, end, flash, song }) => ({
        active, credits, title, end, flash, song,
        photos: photos.map(list => list.map(img => reelFiles.get(img)!)),
        clips: clips.map(v => ({ file: reelFiles.get(v)!, start: starts[v.src] ?? 0 }))
      }), async ({ photos, clips, ...settings }) => {
        const groups: HTMLImageElement[][] = []
        for (const list of photos) {
          const group = []
          for (const file of list) group.push(await loadPhoto(file))
          groups.push(group)
        }
        const videos = []
        const starts: Record<string, number> = {}
        for (const { file, start } of clips) {
          const video = await loadClip(file)
          videos.push(video)
          starts[video.src] = start
        }
        useReel.setState({ ...settings, photos: groups, clips: videos, starts })
      })
    ])
    if (results.some(r => r.status === 'rejected')) throw Error()
  } catch {
    failed.add('restore')
    status('Draft storage unavailable or incomplete. Changes may be lost when you leave.')
  }
}

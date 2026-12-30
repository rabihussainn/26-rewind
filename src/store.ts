import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type Template = 'monthly' | 'reel' | 'scrapbook' | 'letter'

const defaults = {
  template: 'monthly' as Template,
  name: 'A year in my life',
  quote: 'Somewhere between the plans that changed and the moments I never planned, I found my way.',
  year: '2026',
  accent: '#794224',
}

type State = typeof defaults & {
  photos: string[]
  update: (patch: Partial<typeof defaults>) => void
  replace: (index:number,file:File)=>void
  setPhotos: (files: File[]) => void
  reset: () => void
}

export const useRecap = create<State>()(
  persist(
    (set, get) => ({
      ...defaults,
      photos: [],
      update: (patch) => set(patch),
      replace: (index,file) => {
        const photos = [...get().photos]
        if (photos[index]) URL.revokeObjectURL(photos[index])
        photos[index] = URL.createObjectURL(file)
        set({photos})
      },
      setPhotos: (files) => {
        get().photos.forEach((url) => URL.revokeObjectURL(url))
        set({ photos: files.slice(0, 12).map((f) => URL.createObjectURL(f)) })
      },
      reset: () => {
        get().setPhotos([])
        set(defaults)
      },
    }),
    {
      name: 'plotwist-v4',
      // photo URLs expire on reload, so they are not saved
      partialize: ({ template, name, quote, year, accent }) => ({ template, name, quote, year, accent }),
    },
  ),
)

/** Text as shown on the posters, with fallbacks for empty fields. */
export function useText() {
  const name = useRecap((s) => s.name.trim() || defaults.name)
  const quote = useRecap((s) => s.quote.trim() || 'A year of becoming, one little moment at a time.')
  const year = useRecap((s) => s.year.trim() || defaults.year)
  return { name, quote, year }
}

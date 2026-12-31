import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type Template = 'monthly' | 'reel' | 'scrapbook'

const defaults = {
  template: 'monthly' as Template,
  year: '2026',
}

type State = typeof defaults & {
  update: (patch: Partial<typeof defaults>) => void
  reset: () => void
}

export const useRecap = create<State>()(
  persist(
    (set) => ({
      ...defaults,
      update: (patch) => set(patch),
      reset: () => set(defaults),
    }),
    // new key, so a browser that saved "letter" starts fresh
    { name: 'plotwist-v5' },
  ),
)

/** Year as shown on the posters, with a fallback for an empty field. */
export function useText() {
  const year = useRecap((s) => s.year.trim() || defaults.year)
  return { year }
}
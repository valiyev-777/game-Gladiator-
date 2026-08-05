import { createContext, useContext, useRef, type ReactNode, type RefObject } from 'react'
import type { Group } from 'three'

const PlayerRefContext = createContext<RefObject<Group | null> | null>(null)

export function PlayerRefProvider({ children }: { children: ReactNode }) {
  const ref = useRef<Group | null>(null)
  return <PlayerRefContext.Provider value={ref}>{children}</PlayerRefContext.Provider>
}

export function usePlayerRef() {
  const ctx = useContext(PlayerRefContext)
  if (!ctx) throw new Error('usePlayerRef outside provider')
  return ctx
}

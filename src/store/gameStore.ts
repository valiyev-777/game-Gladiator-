import { create } from 'zustand'
import {
  STARTING_INVENTORY,
  type CombatEvent,
  type ItemStack,
  type WeaponId,
} from '../types/game'

interface GameState {
  health: number
  maxHealth: number
  stamina: number
  maxStamina: number
  isDead: boolean
  isBlocking: boolean
  isDodging: boolean
  isAttacking: boolean
  invulnerableUntil: number
  equippedMain: WeaponId
  equippedOff: WeaponId | null
  inventory: ItemStack[]
  inventoryOpen: boolean
  killCount: number
  combatEvents: CombatEvent[]
  spawnPoint: [number, number, number]
  respawnNonce: number
  setBlocking: (v: boolean) => void
  setDodging: (v: boolean) => void
  setAttacking: (v: boolean) => void
  setInvulnerable: (until: number) => void
  spendStamina: (amount: number) => boolean
  regenStamina: (dt: number, sprinting: boolean) => void
  takeDamage: (amount: number, fromBlocking: boolean) => void
  equipMain: (id: WeaponId) => void
  toggleOffhand: () => void
  toggleInventory: () => void
  pushEvent: (event: Omit<CombatEvent, 'id' | 'createdAt'>) => void
  pruneEvents: (now: number) => void
  addKill: () => void
  respawn: () => void
}

let eventSeq = 0

export const useGameStore = create<GameState>((set, get) => ({
  health: 100,
  maxHealth: 100,
  stamina: 100,
  maxStamina: 100,
  isDead: false,
  isBlocking: false,
  isDodging: false,
  isAttacking: false,
  invulnerableUntil: 0,
  equippedMain: 'sword',
  equippedOff: 'shield',
  inventory: STARTING_INVENTORY,
  inventoryOpen: false,
  killCount: 0,
  combatEvents: [],
  spawnPoint: [0, 1.1, 8],
  respawnNonce: 0,

  setBlocking: (v) => set({ isBlocking: v }),
  setDodging: (v) => set({ isDodging: v }),
  setAttacking: (v) => set({ isAttacking: v }),
  setInvulnerable: (until) => set({ invulnerableUntil: until }),

  spendStamina: (amount) => {
    const { stamina, isDead } = get()
    if (isDead || stamina < amount) return false
    set({ stamina: stamina - amount })
    return true
  },

  regenStamina: (dt, sprinting) => {
    const { stamina, maxStamina, isDead, isAttacking, isDodging } = get()
    if (isDead || isAttacking || isDodging || sprinting) return
    const next = Math.min(maxStamina, stamina + 22 * dt)
    if (next !== stamina) set({ stamina: next })
  },

  takeDamage: (amount, fromBlocking) => {
    const state = get()
    if (state.isDead) return
    if (performance.now() < state.invulnerableUntil) return

    let dmg = amount
    if (fromBlocking && state.isBlocking && state.equippedOff === 'shield') {
      dmg *= 0.3
      state.pushEvent({ kind: 'block', position: [0, 1.2, 0] })
    }

    const health = Math.max(0, state.health - dmg)
    if (health <= 0) {
      set({ health: 0, isDead: true, isBlocking: false, isAttacking: false })
      state.pushEvent({ kind: 'death', position: [0, 1, 0] })
      return
    }
    set({ health })
  },

  equipMain: (id) => {
    if (id === 'shield') return
    const has = get().inventory.some((i) => i.id === id)
    if (!has) return
    set({ equippedMain: id })
  },

  toggleOffhand: () => {
    const { equippedOff, inventory } = get()
    const hasShield = inventory.some((i) => i.id === 'shield')
    if (!hasShield) return
    set({ equippedOff: equippedOff ? null : 'shield' })
  },

  toggleInventory: () => set((s) => ({ inventoryOpen: !s.inventoryOpen })),

  pushEvent: (event) => {
    const entry: CombatEvent = {
      ...event,
      id: `e${++eventSeq}`,
      createdAt: performance.now(),
    }
    set((s) => ({ combatEvents: [...s.combatEvents.slice(-20), entry] }))
  },

  pruneEvents: (now) => {
    set((s) => ({
      combatEvents: s.combatEvents.filter((e) => now - e.createdAt < 700),
    }))
  },

  addKill: () => set((s) => ({ killCount: s.killCount + 1 })),

  respawn: () =>
    set((s) => ({
      health: 100,
      stamina: 100,
      isDead: false,
      isBlocking: false,
      isDodging: false,
      isAttacking: false,
      invulnerableUntil: performance.now() + 1500,
      inventoryOpen: false,
      respawnNonce: s.respawnNonce + 1,
    })),
}))

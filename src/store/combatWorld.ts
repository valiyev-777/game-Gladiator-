import { create } from 'zustand'
import type { WeaponId } from '../types/game'

export interface EnemyState {
  id: string
  health: number
  maxHealth: number
  alive: boolean
}

export interface ArrowState {
  id: string
  position: [number, number, number]
  velocity: [number, number, number]
  damage: number
  alive: boolean
}

export const enemyPositions = new Map<string, { x: number; y: number; z: number }>()
export const enemyCooldowns = new Map<string, number>()
/** performance.now() of the last damage taken, used for hit flashes. */
export const enemyHitAt = new Map<string, number>()

interface WorldCombat {
  enemies: EnemyState[]
  arrows: ArrowState[]
  hitEnemy: (id: string, damage: number) => boolean
  spawnArrow: (
    origin: [number, number, number],
    dir: [number, number, number],
    damage: number,
  ) => void
  tickArrows: (dt: number) => void
  killArrow: (id: string) => void
  respawnEnemies: () => void
}

let arrowSeq = 0

const INITIAL: { id: string; x: number; z: number; health: number; cd: number }[] = [
  { id: 'dummy-1', x: 0, z: -4, health: 120, cd: 1.5 },
  { id: 'dummy-2', x: 6, z: 2, health: 100, cd: 2.0 },
  { id: 'dummy-3', x: -6, z: 1, health: 100, cd: 2.2 },
]

function buildEnemies(): EnemyState[] {
  enemyPositions.clear()
  enemyCooldowns.clear()
  enemyHitAt.clear()
  return INITIAL.map((e) => {
    enemyPositions.set(e.id, { x: e.x, y: 0, z: e.z })
    enemyCooldowns.set(e.id, e.cd)
    return {
      id: e.id,
      health: e.health,
      maxHealth: e.health,
      alive: true,
    }
  })
}

export const useCombatWorld = create<WorldCombat>((set, get) => ({
  enemies: buildEnemies(),
  arrows: [],

  hitEnemy: (id, damage) => {
    let killed = false
    enemyHitAt.set(id, performance.now())
    const enemies = get().enemies.map((e) => {
      if (e.id !== id || !e.alive) return e
      const health = Math.max(0, e.health - damage)
      if (health <= 0) killed = true
      return { ...e, health, alive: health > 0 }
    })
    set({ enemies })
    return killed
  },

  spawnArrow: (origin, dir, damage) => {
    const id = `arrow-${++arrowSeq}`
    const speed = 32
    set({
      arrows: [
        ...get().arrows,
        {
          id,
          position: origin,
          velocity: [dir[0] * speed, dir[1] * speed, dir[2] * speed],
          damage,
          alive: true,
        },
      ],
    })
  },

  tickArrows: (dt) => {
    const next = get()
      .arrows.filter((a) => a.alive)
      .map((a) => {
        const y = a.position[1] + a.velocity[1] * dt - 4 * dt
        const x = a.position[0] + a.velocity[0] * dt
        const z = a.position[2] + a.velocity[2] * dt
        return {
          ...a,
          position: [x, y, z] as [number, number, number],
          velocity: [a.velocity[0], a.velocity[1] - 9 * dt, a.velocity[2]] as [
            number,
            number,
            number,
          ],
          alive: y > -1 && Math.hypot(x, z) < 40,
        }
      })
      .filter((a) => a.alive)

    // Avoid React spam when empty
    if (next.length === 0 && get().arrows.length === 0) return
    set({ arrows: next })
  },

  killArrow: (id) => set({ arrows: get().arrows.filter((a) => a.id !== id) }),

  respawnEnemies: () => set({ enemies: buildEnemies(), arrows: [] }),
}))

export type PendingAttack = {
  weaponId: WeaponId
  /** performance.now() timestamp when the hitbox / projectile should fire. */
  releaseAt: number
}

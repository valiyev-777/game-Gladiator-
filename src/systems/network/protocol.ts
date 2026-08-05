import type { WeaponId } from '../../types/game'

export const SPAWN_POINTS: [[number, number, number], [number, number, number]] = [
  [0, 1.1, 8],
  [0, 1.1, -8],
]

export interface PlayerSnapshot {
  x: number
  y: number
  z: number
  yaw: number
  health: number
  maxHealth: number
  stamina: number
  equippedMain: WeaponId
  equippedOff: WeaponId | null
  isBlocking: boolean
  isDodging: boolean
  isAttacking: boolean
  isDead: boolean
  moveSpeed: number
  attackTimer: number
  attackDuration: number
  sprinting: boolean
  airborne: boolean
}

export interface HitPayload {
  damage: number
  weaponId: WeaponId
}

export type RoomPhase = 'waiting' | 'playing' | 'ended'

export function emptySnapshot(
  spawn: [number, number, number] = SPAWN_POINTS[0],
): PlayerSnapshot {
  return {
    x: spawn[0],
    y: spawn[1] - 0.9,
    z: spawn[2],
    yaw: 0,
    health: 100,
    maxHealth: 100,
    stamina: 100,
    equippedMain: 'sword',
    equippedOff: 'shield',
    isBlocking: false,
    isDodging: false,
    isAttacking: false,
    isDead: false,
    moveSpeed: 0,
    attackTimer: 0,
    attackDuration: 0.42,
    sprinting: false,
    airborne: false,
  }
}

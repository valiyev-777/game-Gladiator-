import type { WeaponId } from '../../types/game'

export interface CharacterAnim {
  /** 0..1 normalized planar speed */
  moveSpeed: number
  sprinting: boolean
  /** seconds remaining in the current swing, 0 when idle */
  attackTimer: number
  attackDuration: number
  blocking: boolean
  dodging: boolean
  airborne: boolean
  dead: boolean
  hurtFlash: number
  weaponId: WeaponId
  hasShield: boolean
}

export function createCharacterAnim(): CharacterAnim {
  return {
    moveSpeed: 0,
    sprinting: false,
    attackTimer: 0,
    attackDuration: 0.42,
    blocking: false,
    dodging: false,
    airborne: false,
    dead: false,
    hurtFlash: 0,
    weaponId: 'sword',
    hasShield: true,
  }
}

/** Piecewise swing curve: windup -> strike -> recover. */
export function swingCurve(p: number): number {
  if (p <= 0 || p >= 1) return 0
  if (p < 0.32) {
    const k = p / 0.32
    return -1.35 * easeOut(k)
  }
  if (p < 0.6) {
    const k = (p - 0.32) / 0.28
    return -1.35 + 2.55 * easeIn(k)
  }
  const k = (p - 0.6) / 0.4
  return 1.2 * (1 - easeOut(k))
}

/** Forward reach for thrust weapons (spear). */
export function thrustCurve(p: number): number {
  if (p <= 0 || p >= 1) return 0
  if (p < 0.35) return -0.25 * easeOut(p / 0.35)
  if (p < 0.6) return -0.25 + 1.15 * easeIn((p - 0.35) / 0.25)
  return 0.9 * (1 - easeOut((p - 0.6) / 0.4))
}

/** Bow draw amount 0..1. */
export function drawCurve(p: number): number {
  if (p <= 0 || p >= 1) return 0
  if (p < 0.55) return easeOut(p / 0.55)
  return 1 - easeIn((p - 0.55) / 0.45)
}

export function easeIn(k: number): number {
  return k * k
}

export function easeOut(k: number): number {
  return 1 - (1 - k) * (1 - k)
}

export function damp(current: number, target: number, lambda: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-lambda * dt))
}

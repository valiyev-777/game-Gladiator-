export type WeaponId = 'sword' | 'axe' | 'spear' | 'bow' | 'shield'

export type WeaponSlot = 'main' | 'off'

export interface WeaponDef {
  id: WeaponId
  name: string
  slot: WeaponSlot
  damage: number
  staminaCost: number
  range: number
  cooldown: number
  blockBonus: number
  isRanged: boolean
}

export interface ItemStack {
  id: WeaponId
  quantity: number
}

export interface CombatEvent {
  id: string
  kind: 'hit' | 'block' | 'dodge' | 'death'
  position: [number, number, number]
  createdAt: number
}

export const WEAPONS: Record<WeaponId, WeaponDef> = {
  sword: {
    id: 'sword',
    name: 'Qilich',
    slot: 'main',
    damage: 22,
    staminaCost: 12,
    range: 2.2,
    cooldown: 0.45,
    blockBonus: 0,
    isRanged: false,
  },
  axe: {
    id: 'axe',
    name: 'Bolta',
    slot: 'main',
    damage: 30,
    staminaCost: 18,
    range: 2.0,
    cooldown: 0.7,
    blockBonus: 0,
    isRanged: false,
  },
  spear: {
    id: 'spear',
    name: 'Nayza',
    slot: 'main',
    damage: 18,
    staminaCost: 10,
    range: 3.2,
    cooldown: 0.55,
    blockBonus: 0,
    isRanged: false,
  },
  bow: {
    id: 'bow',
    name: 'Yoy',
    slot: 'main',
    damage: 20,
    staminaCost: 14,
    range: 28,
    cooldown: 0.65,
    blockBonus: 0,
    isRanged: true,
  },
  shield: {
    id: 'shield',
    name: 'Qalqon',
    slot: 'off',
    damage: 0,
    staminaCost: 0,
    range: 0,
    cooldown: 0,
    blockBonus: 0.7,
    isRanged: false,
  },
}

export const STARTING_INVENTORY: ItemStack[] = [
  { id: 'sword', quantity: 1 },
  { id: 'axe', quantity: 1 },
  { id: 'spear', quantity: 1 },
  { id: 'bow', quantity: 1 },
  { id: 'shield', quantity: 1 },
]

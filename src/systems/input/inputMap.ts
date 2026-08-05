export interface InputState {
  forward: boolean
  back: boolean
  left: boolean
  right: boolean
  sprint: boolean
  jump: boolean
  dodge: boolean
  /** Held left mouse button. */
  attack: boolean
  /** One-shot keyboard attack (E), consumed each frame. */
  attackKey: boolean
  blockMouse: boolean
  blockKey: boolean
  inventory: boolean
  respawn: boolean
  weapon1: boolean
  weapon2: boolean
  weapon3: boolean
  weapon4: boolean
  weapon5: boolean
  mouseX: number
  mouseY: number
  lookDeltaX: number
  lookDeltaY: number
}

export function createInputState(): InputState {
  return {
    forward: false,
    back: false,
    left: false,
    right: false,
    sprint: false,
    jump: false,
    dodge: false,
    attack: false,
    attackKey: false,
    blockMouse: false,
    blockKey: false,
    inventory: false,
    respawn: false,
    weapon1: false,
    weapon2: false,
    weapon3: false,
    weapon4: false,
    weapon5: false,
    mouseX: 0,
    mouseY: 0,
    lookDeltaX: 0,
    lookDeltaY: 0,
  }
}

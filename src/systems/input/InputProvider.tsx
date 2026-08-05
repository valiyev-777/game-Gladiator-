import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  type ReactNode,
} from 'react'
import { createInputState, type InputState } from './inputMap'
import { audio } from '../audio/AudioEngine'

const InputContext = createContext<InputState | null>(null)

export function InputProvider({ children }: { children: ReactNode }) {
  const state = useMemo(() => createInputState(), [])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      audio.unlock()
      applyKey(state, e, true)
    }
    const onKeyUp = (e: KeyboardEvent) => applyKey(state, e, false)

    const onMouseDown = (e: MouseEvent) => {
      audio.unlock()
      const target = e.target as HTMLElement | null
      if (target?.closest?.('button, input, .touch-root, .lobby-root, .match-root')) return
      if (e.button === 0) state.attack = true
      if (e.button === 2) state.blockMouse = true
    }

    const onMouseUp = (e: MouseEvent) => {
      if (e.button === 0) state.attack = false
      if (e.button === 2) state.blockMouse = false
    }

    const onMouseMove = (e: MouseEvent) => {
      // Buttons can get stuck when a release happens outside the window.
      if ((e.buttons & 1) === 0) state.attack = false
      if ((e.buttons & 2) === 0) state.blockMouse = false

      if (document.pointerLockElement || e.buttons !== 0) {
        state.lookDeltaX += e.movementX
        state.lookDeltaY += e.movementY
      }
      state.mouseX = e.clientX
      state.mouseY = e.clientY
    }

    const releaseAll = () => {
      state.forward = false
      state.back = false
      state.left = false
      state.right = false
      state.sprint = false
      state.jump = false
      state.dodge = false
      state.attack = false
      state.blockMouse = false
      state.blockKey = false
    }

    const preventContext = (e: Event) => e.preventDefault()

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('mousedown', onMouseDown)
    window.addEventListener('mouseup', onMouseUp)
    window.addEventListener('mousemove', onMouseMove)
    window.addEventListener('blur', releaseAll)
    window.addEventListener('contextmenu', preventContext)

    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('mousedown', onMouseDown)
      window.removeEventListener('mouseup', onMouseUp)
      window.removeEventListener('mousemove', onMouseMove)
      window.removeEventListener('blur', releaseAll)
      window.removeEventListener('contextmenu', preventContext)
    }
  }, [state])

  return <InputContext.Provider value={state}>{children}</InputContext.Provider>
}

function applyKey(state: InputState, e: KeyboardEvent, down: boolean) {
  // Never fight browser shortcuts such as Ctrl+R.
  if (e.ctrlKey || e.metaKey || e.altKey) return

  switch (e.code) {
    case 'KeyW':
    case 'ArrowUp':
      state.forward = down
      break
    case 'KeyS':
    case 'ArrowDown':
      state.back = down
      break
    case 'KeyA':
    case 'ArrowLeft':
      state.left = down
      break
    case 'KeyD':
    case 'ArrowRight':
      state.right = down
      break
    case 'ShiftLeft':
    case 'ShiftRight':
      state.sprint = down
      break
    case 'Space':
      if (down) e.preventDefault()
      state.jump = down
      break
    case 'KeyQ':
      state.dodge = down
      break
    case 'KeyF':
      state.blockKey = down
      break
    case 'KeyE':
      if (down) state.attackKey = true
      break
    case 'KeyI':
    case 'Tab':
      if (down) {
        e.preventDefault()
        state.inventory = true
      }
      break
    case 'KeyR':
    case 'Enter':
      if (down) state.respawn = true
      break
    case 'Digit1':
      if (down) state.weapon1 = true
      break
    case 'Digit2':
      if (down) state.weapon2 = true
      break
    case 'Digit3':
      if (down) state.weapon3 = true
      break
    case 'Digit4':
      if (down) state.weapon4 = true
      break
    case 'Digit5':
      if (down) state.weapon5 = true
      break
  }
}

export function useInput(): InputState {
  const ctx = useContext(InputContext)
  if (!ctx) throw new Error('useInput must be used within InputProvider')
  return ctx
}

export function isBlockHeld(state: InputState): boolean {
  return state.blockMouse || state.blockKey
}

export function isAttackPressed(state: InputState): boolean {
  return state.attack || state.attackKey
}

export function consumeEdge(state: InputState) {
  state.inventory = false
  state.respawn = false
  state.attackKey = false
  state.weapon1 = false
  state.weapon2 = false
  state.weapon3 = false
  state.weapon4 = false
  state.weapon5 = false
}

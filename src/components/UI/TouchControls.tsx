import { useCallback, useEffect, useRef, useState } from 'react'
import { useInput } from '../../systems/input/InputProvider'
import './touch.css'

export function isTouchPrimary() {
  if (typeof window === 'undefined') return false
  return (
    window.matchMedia('(pointer: coarse)').matches ||
    navigator.maxTouchPoints > 0
  )
}

/**
 * Virtual stick + look pad + action buttons. Mutates the shared InputState
 * so Player / camera keep the same code path as keyboard/mouse.
 */
export function TouchControls({ enabled }: { enabled: boolean }) {
  const input = useInput()
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    setVisible(enabled && isTouchPrimary())
  }, [enabled])

  useEffect(() => {
    if (!visible) return
    // Soften browser gestures that steal drag events in-game.
    const prev = document.body.style.touchAction
    document.body.style.touchAction = 'none'
    return () => {
      document.body.style.touchAction = prev
    }
  }, [visible])

  if (!visible) return null

  return (
    <div className="touch-root" aria-hidden>
      <VirtualStick input={input} />
      <LookPad input={input} />
      <div className="touch-actions">
        <HoldButton
          className="touch-btn attack"
          label="Hujum"
          onDown={() => {
            input.attack = true
          }}
          onUp={() => {
            input.attack = false
          }}
        />
        <HoldButton
          className="touch-btn block"
          label="Himoya"
          onDown={() => {
            input.blockKey = true
          }}
          onUp={() => {
            input.blockKey = false
          }}
        />
        <HoldButton
          className="touch-btn dodge"
          label="Dodge"
          onDown={() => {
            input.dodge = true
          }}
          onUp={() => {
            input.dodge = false
          }}
        />
        <HoldButton
          className="touch-btn jump"
          label="Sakrash"
          onDown={() => {
            input.jump = true
          }}
          onUp={() => {
            input.jump = false
          }}
        />
        <HoldButton
          className="touch-btn sprint"
          label="Yugur"
          onDown={() => {
            input.sprint = true
          }}
          onUp={() => {
            input.sprint = false
          }}
        />
      </div>
    </div>
  )
}

function HoldButton({
  className,
  label,
  onDown,
  onUp,
}: {
  className: string
  label: string
  onDown: () => void
  onUp: () => void
}) {
  const active = useRef(false)
  const end = useCallback(() => {
    if (!active.current) return
    active.current = false
    onUp()
  }, [onUp])

  return (
    <button
      type="button"
      className={className}
      onPointerDown={(e) => {
        e.preventDefault()
        e.stopPropagation()
        ;(e.target as HTMLElement).setPointerCapture(e.pointerId)
        active.current = true
        onDown()
      }}
      onPointerUp={end}
      onPointerCancel={end}
      onPointerLeave={end}
    >
      {label}
    </button>
  )
}

function VirtualStick({ input }: { input: ReturnType<typeof useInput> }) {
  const base = useRef<HTMLDivElement>(null)
  const knob = useRef<HTMLDivElement>(null)
  const pointerId = useRef<number | null>(null)
  const origin = useRef({ x: 0, y: 0 })

  const clearMove = () => {
    input.forward = false
    input.back = false
    input.left = false
    input.right = false
    if (knob.current) {
      knob.current.style.transform = 'translate(-50%, -50%)'
    }
  }

  const apply = (clientX: number, clientY: number) => {
    const dx = clientX - origin.current.x
    const dy = clientY - origin.current.y
    const max = 48
    const len = Math.hypot(dx, dy)
    const scale = len > max ? max / len : 1
    const nx = dx * scale
    const ny = dy * scale
    if (knob.current) {
      knob.current.style.transform = `translate(calc(-50% + ${nx}px), calc(-50% + ${ny}px))`
    }
    const dead = 10
    input.forward = ny < -dead
    input.back = ny > dead
    input.left = nx < -dead
    input.right = nx > dead
  }

  return (
    <div
      ref={base}
      className="touch-stick"
      onPointerDown={(e) => {
        e.preventDefault()
        e.stopPropagation()
        pointerId.current = e.pointerId
        origin.current = { x: e.clientX, y: e.clientY }
        base.current?.setPointerCapture(e.pointerId)
        apply(e.clientX, e.clientY)
      }}
      onPointerMove={(e) => {
        if (pointerId.current !== e.pointerId) return
        apply(e.clientX, e.clientY)
      }}
      onPointerUp={(e) => {
        if (pointerId.current !== e.pointerId) return
        pointerId.current = null
        clearMove()
      }}
      onPointerCancel={() => {
        pointerId.current = null
        clearMove()
      }}
    >
      <div ref={knob} className="touch-stick-knob" />
    </div>
  )
}

function LookPad({ input }: { input: ReturnType<typeof useInput> }) {
  const pointerId = useRef<number | null>(null)
  const last = useRef({ x: 0, y: 0 })

  return (
    <div
      className="touch-look"
      onPointerDown={(e) => {
        // Don't steal events from action buttons (they're siblings).
        e.preventDefault()
        pointerId.current = e.pointerId
        last.current = { x: e.clientX, y: e.clientY }
        ;(e.target as HTMLElement).setPointerCapture(e.pointerId)
      }}
      onPointerMove={(e) => {
        if (pointerId.current !== e.pointerId) return
        const dx = e.clientX - last.current.x
        const dy = e.clientY - last.current.y
        last.current = { x: e.clientX, y: e.clientY }
        input.lookDeltaX += dx
        input.lookDeltaY += dy
      }}
      onPointerUp={(e) => {
        if (pointerId.current !== e.pointerId) return
        pointerId.current = null
      }}
      onPointerCancel={() => {
        pointerId.current = null
      }}
    />
  )
}

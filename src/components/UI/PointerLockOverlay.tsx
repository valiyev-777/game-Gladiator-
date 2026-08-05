import { useCallback, useEffect, useState } from 'react'
import { audio } from '../../systems/audio/AudioEngine'
import { isTouchPrimary } from './TouchControls'
import './overlay.css'

export function PointerLockOverlay() {
  const [locked, setLocked] = useState(false)
  const [dismissed, setDismissed] = useState(false)
  const touch = isTouchPrimary()

  useEffect(() => {
    const onChange = () => setLocked(document.pointerLockElement !== null)
    document.addEventListener('pointerlockchange', onChange)
    return () => document.removeEventListener('pointerlockchange', onChange)
  }, [])

  const start = useCallback(() => {
    audio.unlock()
    setDismissed(true)
    if (touch) return
    const canvas = document.querySelector('canvas')
    void Promise.resolve(canvas?.requestPointerLock()).catch(() => undefined)
  }, [touch])

  if (locked || dismissed) {
    if (touch) return null
    return locked ? null : <RelockHint onClick={start} />
  }

  return (
    <button type="button" className="lock-overlay" onClick={start}>
      <div className="lock-card">
        <h1>Arena Duel</h1>
        <p className="lock-cta">
          {touch ? 'Boshlash uchun bosing — sensor boshqaruv ochiladi' : 'Boshlash uchun bosing'}
        </p>
        {!touch && (
          <div className="lock-keys">
            <span>
              <kbd>W</kbd>
              <kbd>A</kbd>
              <kbd>S</kbd>
              <kbd>D</kbd> yurish
            </span>
            <span>
              <kbd>Shift</kbd> sprint
            </span>
            <span>
              <kbd>Space</kbd> sakrash
            </span>
            <span>
              <kbd>Q</kbd> dodge
            </span>
            <span>
              <kbd>LMB</kbd> / <kbd>E</kbd> hujum
            </span>
            <span>
              <kbd>RMB</kbd> / <kbd>F</kbd> himoya
            </span>
            <span>
              <kbd>1</kbd>-<kbd>4</kbd> qurol
            </span>
            <span>
              <kbd>5</kbd> qalqon
            </span>
          </div>
        )}
        {touch && (
          <div className="lock-keys">
            <span>Chap stick — yurish</span>
            <span>O‘ng zona — kamera</span>
            <span>Hujum / Himoya / Dodge</span>
          </div>
        )}
      </div>
    </button>
  )
}

function RelockHint({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" className="relock" onClick={onClick}>
      Kamerani qulflash
    </button>
  )
}

import { useState } from 'react'
import {
  createRoom,
  joinRoom,
  leaveRoom,
  startOffline,
} from '../../systems/network/socket'
import { useNetworkStore } from '../../systems/network/networkStore'
import './lobby.css'

export function Lobby() {
  const phase = useNetworkStore((s) => s.phase)
  const roomCode = useNetworkStore((s) => s.roomCode)
  const statusMessage = useNetworkStore((s) => s.statusMessage)
  const error = useNetworkStore((s) => s.error)
  const connected = useNetworkStore((s) => s.connected)
  const connecting = useNetworkStore((s) => s.connecting)
  const [joinCode, setJoinCode] = useState('')

  if (phase === 'playing' || phase === 'ended') return null

  const waiting = phase === 'waiting'

  return (
    <div className="lobby-root">
      <div className="lobby-panel">
        <p className="lobby-brand">Arena Duel</p>
        <h1>{waiting ? 'Xona tayyor' : 'Jang maydoni'}</h1>
        <p className="lobby-sub">
          {waiting
            ? 'Sherigingiz shu kod bilan kirsin'
            : 'Telefon yoki kompyuterda 1 vs 1 yoki yakkalik o‘ynang'}
        </p>

        {waiting ? (
          <div className="lobby-waiting">
            <div className="lobby-code">{roomCode}</div>
            <p>{statusMessage || 'Sherik kutilmoqda…'}</p>
            <p className="lobby-conn">{connected ? 'Ulangan' : 'Serverga ulanmoqda…'}</p>
            <button type="button" className="lobby-btn ghost" onClick={() => leaveRoom()}>
              Bekor qilish
            </button>
          </div>
        ) : (
          <div className="lobby-actions">
            <button type="button" className="lobby-btn primary" onClick={() => startOffline()}>
              Yakkalik (AI)
            </button>
            <button
              type="button"
              className="lobby-btn"
              disabled={connecting}
              onClick={() => createRoom()}
            >
              {connecting ? 'Serverga ulanmoqda…' : 'Xona yaratish'}
            </button>
            <div className="lobby-join">
              <input
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                maxLength={6}
                placeholder="XONA KODI"
                aria-label="Xona kodi"
              />
              <button
                type="button"
                className="lobby-btn"
                disabled={joinCode.trim().length < 4 || connecting}
                onClick={() => joinRoom(joinCode.trim())}
              >
                Kirish
              </button>
            </div>
            {error && <p className="lobby-error">{error}</p>}
            {connected && !error && <p className="lobby-conn">Server ulangan</p>}
          </div>
        )}
      </div>
    </div>
  )
}

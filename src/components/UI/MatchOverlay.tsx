import {
  getMySocketId,
  leaveRoom,
  requestRematch,
} from '../../systems/network/socket'
import { useNetworkStore } from '../../systems/network/networkStore'
import './match.css'

export function MatchOverlay() {
  const phase = useNetworkStore((s) => s.phase)
  const mode = useNetworkStore((s) => s.mode)
  const winnerId = useNetworkStore((s) => s.winnerId)
  const localRematch = useNetworkStore((s) => s.localRematch)
  const remoteRematch = useNetworkStore((s) => s.remoteRematch)

  if (mode !== 'online' || phase !== 'ended') return null

  const me = getMySocketId()
  const won = winnerId && me && winnerId === me

  return (
    <div className="match-root">
      <div className="match-card">
        <h1>{won ? 'G‘alaba!' : 'Mag‘lubiyat'}</h1>
        <p>1 vs 1 jang yakunlandi</p>
        <div className="match-actions">
          <button
            type="button"
            className="match-btn primary"
            disabled={localRematch}
            onClick={() => requestRematch()}
          >
            {localRematch ? 'Sherik kutilmoqda…' : 'Yana o‘ynash'}
          </button>
          <button type="button" className="match-btn" onClick={() => leaveRoom()}>
            Lobbi
          </button>
        </div>
        <p className="match-votes">
          Tayyor: {Number(localRematch) + Number(remoteRematch)} / 2
        </p>
      </div>
    </div>
  )
}

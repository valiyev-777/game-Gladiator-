import { io, type Socket } from 'socket.io-client'
import { useNetworkStore } from './networkStore'
import type { HitPayload, PlayerSnapshot } from './protocol'
import { useGameStore } from '../../store/gameStore'
import { useCombatWorld } from '../../store/combatWorld'
import { audio } from '../audio/AudioEngine'

let socket: Socket | null = null
let myId: string | null = null

function url() {
  const env = import.meta.env.VITE_SOCKET_URL as string | undefined
  if (env) return env
  const { protocol, hostname } = window.location
  // Dev: Vite proxies /socket.io → :3001
  if (import.meta.env.DEV) return undefined
  return `${protocol}//${hostname}:3001`
}

export function getSocket() {
  return socket
}

export function getMySocketId() {
  return myId
}

export function connectSocket() {
  // Reuse a pending socket; creating a second one leaks the first listener set.
  if (socket) {
    if (!socket.connected) socket.connect()
    return socket
  }

  useNetworkStore.getState().setConnecting(true)
  socket = io(url(), {
    path: '/socket.io',
    transports: ['websocket', 'polling'],
    autoConnect: true,
    reconnectionAttempts: 5,
    timeout: 6000,
  })

  socket.on('connect', () => {
    myId = socket?.id ?? null
    const net = useNetworkStore.getState()
    net.setConnected(true)
    net.setError(null)
  })

  socket.on('connect_error', () => {
    const net = useNetworkStore.getState()
    net.setConnected(false)
    net.setConnecting(false)
    net.setError(
      'Serverga ulanib bo‘lmadi. Terminalda "npm run dev" ishlayotganini tekshiring (server porti 3001).',
    )
  })

  socket.on('disconnect', () => {
    useNetworkStore.getState().setConnected(false)
  })

  socket.on('server:hello', (payload: { id: string }) => {
    myId = payload.id
  })

  socket.on('room:waiting', (payload: { code: string; playerIndex: 0 | 1 }) => {
    useNetworkStore.getState().setWaiting(payload.code, payload.playerIndex)
  })

  socket.on(
    'room:start',
    (payload: {
      code: string
      playerIndex: 0 | 1
      opponentId: string
      rematch?: boolean
    }) => {
      const store = useGameStore.getState()
      const netStore = useNetworkStore.getState()
      netStore.setPlaying(payload.playerIndex, payload.code)
      // Reset local fighter for new/rematch round
      store.respawn()
      useGameStore.setState({
        spawnPoint: netStore.localSpawn(),
        killCount: 0,
        isDead: false,
        health: 100,
        stamina: 100,
      })
      audio.play('ui')
    },
  )

  socket.on('room:error', (payload: { message: string }) => {
    useNetworkStore.getState().setError(payload.message)
  })

  socket.on('room:peerLeft', () => {
    const net = useNetworkStore.getState()
    if (net.roomCode) {
      net.setWaiting(net.roomCode, net.playerIndex ?? 0)
      net.setStatus('Sherik chiqib ketdi — yangi raqib kutilmoqda…')
    }
  })

  socket.on('player:state', (snap: PlayerSnapshot) => {
    useNetworkStore.getState().setRemote(snap)
  })

  socket.on('player:hit', (payload: HitPayload) => {
    useNetworkStore.getState().queueHit(payload)
  })

  socket.on('match:ended', (payload: { winnerId: string | null }) => {
    useNetworkStore.getState().setEnded(payload.winnerId ?? '')
    audio.play('ui')
  })

  socket.on(
    'match:rematchVotes',
    (payload: { votes: string[]; needed: number }) => {
      const local = myId ? payload.votes.includes(myId) : false
      const remote = payload.votes.some((id) => id !== myId)
      useNetworkStore.getState().setRematchVotes(local, remote)
    },
  )

  return socket
}

export function disconnectSocket() {
  socket?.disconnect()
  socket = null
  myId = null
  useNetworkStore.getState().setConnected(false)
}

export function createRoom() {
  const s = connectSocket()
  const net = useNetworkStore.getState()
  net.setError(null)
  net.setConnecting(!s.connected)
  s.emit('room:create')
}

export function joinRoom(code: string) {
  const s = connectSocket()
  const net = useNetworkStore.getState()
  net.setError(null)
  net.setConnecting(!s.connected)
  s.emit('room:join', { code })
}

export function leaveRoom() {
  socket?.emit('room:leave')
  useNetworkStore.getState().setLobby()
}

export function sendPlayerState(snap: PlayerSnapshot) {
  socket?.emit('player:state', snap)
}

export function sendHit(payload: HitPayload) {
  socket?.emit('player:hit', payload)
}

export function sendMatchEnd(winnerId: string) {
  socket?.emit('match:end', { winnerId })
}

export function requestRematch() {
  socket?.emit('match:rematch')
  useNetworkStore.getState().setRematchVotes(true, useNetworkStore.getState().remoteRematch)
}

export function startOffline() {
  useNetworkStore.setState({
    mode: 'offline',
    phase: 'playing',
    roomCode: null,
    playerIndex: 0,
    remote: null,
    winnerId: null,
    error: null,
    statusMessage: '',
    matchId: useNetworkStore.getState().matchId + 1,
  })
  useGameStore.setState({
    spawnPoint: [0, 1.1, 8],
    health: 100,
    stamina: 100,
    isDead: false,
    killCount: 0,
  })
  useGameStore.getState().respawn()
  useCombatWorld.getState().respawnEnemies()
}

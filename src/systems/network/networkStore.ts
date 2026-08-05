import { create } from 'zustand'
import type { HitPayload, PlayerSnapshot, RoomPhase } from './protocol'
import { emptySnapshot, SPAWN_POINTS } from './protocol'

export type GameMode = 'offline' | 'online' | null

interface NetworkState {
  mode: GameMode
  phase: RoomPhase | 'lobby'
  roomCode: string | null
  playerIndex: 0 | 1 | null
  connected: boolean
  connecting: boolean
  statusMessage: string
  error: string | null
  remote: PlayerSnapshot | null
  winnerId: string | null
  localRematch: boolean
  remoteRematch: boolean
  matchId: number
  pendingHit: HitPayload | null
  setMode: (mode: GameMode) => void
  setLobby: () => void
  setWaiting: (roomCode: string, playerIndex: 0 | 1) => void
  setPlaying: (playerIndex: 0 | 1, roomCode: string) => void
  setEnded: (winnerId: string) => void
  setRemote: (snap: PlayerSnapshot) => void
  setConnected: (v: boolean) => void
  setConnecting: (v: boolean) => void
  setError: (msg: string | null) => void
  setStatus: (msg: string) => void
  setRematchVotes: (local: boolean, remote: boolean) => void
  queueHit: (hit: HitPayload | null) => void
  bumpMatch: () => void
  localSpawn: () => [number, number, number]
}

export const useNetworkStore = create<NetworkState>((set, get) => ({
  mode: null,
  phase: 'lobby',
  roomCode: null,
  playerIndex: null,
  connected: false,
  connecting: false,
  statusMessage: '',
  error: null,
  remote: null,
  winnerId: null,
  localRematch: false,
  remoteRematch: false,
  matchId: 0,
  pendingHit: null,

  setMode: (mode) => set({ mode }),
  setLobby: () =>
    set({
      mode: null,
      phase: 'lobby',
      roomCode: null,
      playerIndex: null,
      remote: null,
      winnerId: null,
      localRematch: false,
      remoteRematch: false,
      error: null,
      statusMessage: '',
      pendingHit: null,
      connecting: false,
    }),
  setWaiting: (roomCode, playerIndex) =>
    set({
      mode: 'online',
      phase: 'waiting',
      roomCode,
      playerIndex,
      remote: null,
      winnerId: null,
      localRematch: false,
      remoteRematch: false,
      error: null,
      connecting: false,
      statusMessage: `Xona: ${roomCode} — sherik kutilmoqda…`,
    }),
  setPlaying: (playerIndex, roomCode) =>
    set({
      mode: 'online',
      phase: 'playing',
      playerIndex,
      roomCode,
      remote: emptySnapshot(SPAWN_POINTS[playerIndex === 0 ? 1 : 0]),
      winnerId: null,
      localRematch: false,
      remoteRematch: false,
      statusMessage: '',
      error: null,
      matchId: get().matchId + 1,
    }),
  setEnded: (winnerId) =>
    set({
      phase: 'ended',
      winnerId,
      localRematch: false,
      remoteRematch: false,
    }),
  setRemote: (snap) => set({ remote: snap }),
  setConnected: (v) => set({ connected: v, connecting: v ? false : get().connecting }),
  setConnecting: (v) => set({ connecting: v }),
  setError: (msg) => set({ error: msg }),
  setStatus: (msg) => set({ statusMessage: msg }),
  setRematchVotes: (local, remote) =>
    set({ localRematch: local, remoteRematch: remote }),
  queueHit: (hit) => set({ pendingHit: hit }),
  bumpMatch: () => set((s) => ({ matchId: s.matchId + 1 })),
  localSpawn: () => {
    const idx = get().playerIndex ?? 0
    return SPAWN_POINTS[idx]
  },
}))

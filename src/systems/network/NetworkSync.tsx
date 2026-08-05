import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { usePlayerRef } from '../../systems/player/PlayerRef'
import { useGameStore } from '../../store/gameStore'
import { useNetworkStore } from './networkStore'
import { sendMatchEnd, sendPlayerState } from './socket'
import type { PlayerSnapshot } from './protocol'
import { audio } from '../audio/AudioEngine'

const SEND_INTERVAL = 1 / 18

/** Applies inbound hits and broadcasts local fighter state while online. */
export function NetworkSync() {
  const playerRef = usePlayerRef()
  const sendAcc = useRef(0)
  const matchEndSent = useRef(false)
  const lastMatchId = useRef(-1)

  useFrame((_, rawDt) => {
    const net = useNetworkStore.getState()
    if (net.mode !== 'online' || (net.phase !== 'playing' && net.phase !== 'ended')) {
      return
    }

    if (net.matchId !== lastMatchId.current) {
      lastMatchId.current = net.matchId
      matchEndSent.current = false
    }

    const store = useGameStore.getState()
    const hit = net.pendingHit
    if (hit && net.phase === 'playing') {
      net.queueHit(null)
      const wasBlocking = store.isBlocking
      store.takeDamage(hit.damage, wasBlocking)
      const after = useGameStore.getState()
      if (after.isDead) {
        audio.play('death')
        if (!matchEndSent.current) {
          matchEndSent.current = true
          sendMatchEnd('opponent')
        }
      } else {
        audio.play(wasBlocking ? 'block' : 'hurt')
      }
    }

    // Also watch remote death via snapshots so the winner screen opens for the attacker.
    const remote = net.remote
    if (
      remote?.isDead &&
      net.phase === 'playing' &&
      !store.isDead &&
      !matchEndSent.current
    ) {
      matchEndSent.current = true
      sendMatchEnd('me')
      store.addKill()
    }

    if (store.isDead && net.phase === 'playing' && !matchEndSent.current) {
      matchEndSent.current = true
      sendMatchEnd('opponent')
    }

    if (net.phase !== 'playing') return

    sendAcc.current += Math.min(rawDt, 0.05)
    if (sendAcc.current < SEND_INTERVAL) return
    sendAcc.current = 0

    const mesh = playerRef.current
    if (!mesh) return

    const snap: PlayerSnapshot = {
      x: mesh.position.x,
      y: mesh.position.y,
      z: mesh.position.z,
      yaw: mesh.rotation.y,
      health: store.health,
      maxHealth: store.maxHealth,
      stamina: store.stamina,
      equippedMain: store.equippedMain,
      equippedOff: store.equippedOff,
      isBlocking: store.isBlocking,
      isDodging: store.isDodging,
      isAttacking: store.isAttacking,
      isDead: store.isDead,
      moveSpeed: (mesh.userData.netMoveSpeed as number) ?? 0,
      attackTimer: (mesh.userData.netAttackTimer as number) ?? 0,
      attackDuration: (mesh.userData.netAttackDuration as number) ?? 0.42,
      sprinting: Boolean(mesh.userData.netSprinting),
      airborne: Boolean(mesh.userData.netAirborne),
    }
    sendPlayerState(snap)
  })

  return null
}

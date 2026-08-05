import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { ArrowMesh } from './WeaponMesh'
import { usePlayerRef } from '../../systems/player/PlayerRef'
import { useGameStore } from '../../store/gameStore'
import {
  enemyPositions,
  useCombatWorld,
  type PendingAttack,
} from '../../store/combatWorld'
import { WEAPONS } from '../../types/game'
import { audio } from '../../systems/audio/AudioEngine'
import { useNetworkStore } from '../../systems/network/networkStore'
import { sendHit } from '../../systems/network/socket'

const _fwd = new THREE.Vector3()
const _to = new THREE.Vector3()

export function CombatSystem() {
  const playerRef = usePlayerRef()

  useFrame((_, rawDt) => {
    const player = playerRef.current
    if (!player) return

    const dt = Math.min(rawDt, 0.05)
    const world = useCombatWorld.getState()
    const store = useGameStore.getState()
    const net = useNetworkStore.getState()
    const online = net.mode === 'online' && net.phase === 'playing'
    world.tickArrows(dt)

    const pending = player.userData.pendingAttack as PendingAttack | null | undefined
    if (pending && performance.now() >= pending.releaseAt) {
      player.userData.pendingAttack = null
      resolveAttack(pending, player, online)
    }

    for (const arrow of [...useCombatWorld.getState().arrows]) {
      if (online) {
        const remote = useNetworkStore.getState().remote
        if (remote && !remote.isDead) {
          const dx = arrow.position[0] - remote.x
          const dy = arrow.position[1] - (remote.y + 1.1)
          const dz = arrow.position[2] - remote.z
          if (dx * dx + dy * dy + dz * dz < 0.85) {
            world.killArrow(arrow.id)
            store.pushEvent({ kind: 'hit', position: [remote.x, remote.y + 1.2, remote.z] })
            audio.play('hit')
            sendHit({ damage: arrow.damage, weaponId: 'bow' })
          }
        }
        continue
      }

      for (const enemy of useCombatWorld.getState().enemies) {
        if (!enemy.alive) continue
        const ep = enemyPositions.get(enemy.id)
        if (!ep) continue
        const dx = arrow.position[0] - ep.x
        const dy = arrow.position[1] - 1.1
        const dz = arrow.position[2] - ep.z
        if (dx * dx + dy * dy + dz * dz < 0.75) {
          const killed = world.hitEnemy(enemy.id, arrow.damage)
          world.killArrow(arrow.id)
          store.pushEvent({ kind: 'hit', position: [ep.x, 1.2, ep.z] })
          audio.play('hit')
          if (killed) store.addKill()
          break
        }
      }
    }
  })

  return <ArrowProjectiles />
}

function resolveAttack(pending: PendingAttack, player: THREE.Group, online: boolean) {
  const world = useCombatWorld.getState()
  const store = useGameStore.getState()
  const weapon = WEAPONS[pending.weaponId]
  const yaw = player.rotation.y
  _fwd.set(Math.sin(yaw), 0, Math.cos(yaw))

  if (weapon.isRanged) {
    const origin: [number, number, number] = [
      player.position.x + _fwd.x * 0.7,
      player.position.y + 1.35,
      player.position.z + _fwd.z * 0.7,
    ]
    const dir = new THREE.Vector3(_fwd.x, 0.04, _fwd.z).normalize()
    world.spawnArrow(origin, [dir.x, dir.y, dir.z], weapon.damage)
    return
  }

  if (online) {
    const remote = useNetworkStore.getState().remote
    if (!remote || remote.isDead) return
    _to.set(remote.x - player.position.x, 0, remote.z - player.position.z)
    const dist = _to.length()
    if (dist > weapon.range + 0.5 || dist < 0.01) return
    _to.normalize()
    if (_fwd.dot(_to) < 0.25) return

    store.pushEvent({ kind: 'hit', position: [remote.x, remote.y + 1.2, remote.z] })
    audio.play('hit')
    sendHit({ damage: weapon.damage, weaponId: weapon.id })
    return
  }

  let landed = false
  for (const enemy of world.enemies) {
    if (!enemy.alive) continue
    const ep = enemyPositions.get(enemy.id)
    if (!ep) continue

    _to.set(ep.x - player.position.x, 0, ep.z - player.position.z)
    const dist = _to.length()
    if (dist > weapon.range + 0.5 || dist < 0.01) continue
    _to.normalize()
    if (_fwd.dot(_to) < 0.25) continue

    const killed = world.hitEnemy(enemy.id, weapon.damage)
    store.pushEvent({ kind: 'hit', position: [ep.x, 1.2, ep.z] })
    landed = true
    if (killed) store.addKill()
  }

  if (landed) audio.play('hit')
}

function ArrowProjectiles() {
  const arrows = useCombatWorld((s) => s.arrows)
  return (
    <group>
      {arrows.map((a) => (
        <group
          key={a.id}
          position={a.position}
          rotation={[
            0,
            Math.atan2(-a.velocity[2], a.velocity[0]),
            Math.atan2(a.velocity[1], Math.hypot(a.velocity[0], a.velocity[2])),
          ]}
        >
          <ArrowMesh />
        </group>
      ))}
    </group>
  )
}

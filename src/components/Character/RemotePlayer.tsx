import { useFrame } from '@react-three/fiber'
import { Billboard } from '@react-three/drei'
import { useRef } from 'react'
import type { Group, Mesh } from 'three'
import { CharacterRig, ENEMY_PALETTE } from './CharacterRig'
import { createCharacterAnim } from '../../systems/player/characterAnim'
import { useNetworkStore } from '../../systems/network/networkStore'
import type { PlayerSnapshot } from '../../systems/network/protocol'

/** Interpolated opponent avatar driven by network snapshots. */
export function RemotePlayer() {
  const group = useRef<Group>(null)
  const bar = useRef<Mesh>(null)
  const anim = useRef(createCharacterAnim())
  const display = useRef<PlayerSnapshot | null>(null)
  const lastHealth = useRef(100)

  // Equipment changes re-render the weapon mesh.
  const remoteEquip = useNetworkStore((s) => s.remote?.equippedMain ?? 'sword')
  const remoteShield = useNetworkStore((s) => s.remote?.equippedOff === 'shield')

  useFrame((_, rawDt) => {
    const g = group.current
    const remote = useNetworkStore.getState().remote
    if (!g || !remote) return
    const dt = Math.min(rawDt, 0.05)

    if (!display.current) {
      display.current = { ...remote }
    } else {
      const d = display.current
      const k = 1 - Math.exp(-14 * dt)
      d.x += (remote.x - d.x) * k
      d.y += (remote.y - d.y) * k
      d.z += (remote.z - d.z) * k
      d.yaw = dampAngle(d.yaw, remote.yaw, 14, dt)
      d.health = remote.health
      d.maxHealth = remote.maxHealth
      d.isDead = remote.isDead
      d.isBlocking = remote.isBlocking
      d.isDodging = remote.isDodging
      d.isAttacking = remote.isAttacking
      d.moveSpeed = remote.moveSpeed
      d.attackTimer = remote.attackTimer
      d.attackDuration = remote.attackDuration
      d.sprinting = remote.sprinting
      d.airborne = remote.airborne
      d.equippedMain = remote.equippedMain
      d.equippedOff = remote.equippedOff
    }

    const d = display.current
    g.position.set(d.x, d.y, d.z)
    g.rotation.y = d.yaw

    const a = anim.current
    a.weaponId = d.equippedMain
    a.hasShield = d.equippedOff === 'shield'
    a.dead = d.isDead
    a.blocking = d.isBlocking
    a.dodging = d.isDodging
    a.sprinting = d.sprinting
    a.airborne = d.airborne
    a.moveSpeed = d.moveSpeed
    a.attackTimer = d.attackTimer
    a.attackDuration = d.attackDuration

    if (d.health < lastHealth.current) a.hurtFlash = 0.35
    lastHealth.current = d.health

    if (bar.current) {
      const ratio = Math.max(0.001, d.health / d.maxHealth)
      bar.current.scale.x = ratio
      bar.current.position.x = -(0.9 - 0.9 * ratio) / 2
      if (bar.current.parent) bar.current.parent.visible = !d.isDead
    }

    g.userData.remoteAlive = !d.isDead
    g.userData.remoteBlocking = d.isBlocking
  })

  return (
    <group ref={group}>
      <CharacterRig
        anim={anim}
        weaponId={remoteEquip}
        hasShield={remoteShield}
        palette={ENEMY_PALETTE}
      />
      <Billboard position={[0, 2.2, 0]}>
        <mesh>
          <planeGeometry args={[0.9, 0.09]} />
          <meshBasicMaterial color="#141414" />
        </mesh>
        <mesh ref={bar} position={[0, 0, 0.01]}>
          <planeGeometry args={[0.9, 0.09]} />
          <meshBasicMaterial color="#c43c3c" />
        </mesh>
      </Billboard>
    </group>
  )
}

function dampAngle(current: number, target: number, lambda: number, dt: number): number {
  let delta = target - current
  while (delta > Math.PI) delta -= Math.PI * 2
  while (delta < -Math.PI) delta += Math.PI * 2
  return current + delta * (1 - Math.exp(-lambda * dt))
}

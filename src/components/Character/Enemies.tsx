import { useFrame } from '@react-three/fiber'
import { Billboard } from '@react-three/drei'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { CharacterRig, ENEMY_PALETTE } from './CharacterRig'
import { usePlayerRef } from '../../systems/player/PlayerRef'
import { createCharacterAnim } from '../../systems/player/characterAnim'
import {
  enemyCooldowns,
  enemyHitAt,
  enemyPositions,
  useCombatWorld,
} from '../../store/combatWorld'
import { useGameStore } from '../../store/gameStore'
import { audio } from '../../systems/audio/AudioEngine'

const CHASE_SPEED = 2.4
const ATTACK_RANGE = 2.0
const ATTACK_DURATION = 0.55
const ATTACK_RELEASE = 0.5
const ATTACK_DAMAGE = 14
const SPAWNS: Record<string, [number, number, number]> = {
  'dummy-1': [0, 0, -4],
  'dummy-2': [6, 0, 2],
  'dummy-3': [-6, 0, 1],
}

function Enemy({ id, maxHealth }: { id: string; maxHealth: number }) {
  const spawn = SPAWNS[id] ?? [0, 0, 0]
  const group = useRef<THREE.Group>(null)
  const bar = useRef<THREE.Mesh>(null)
  const playerRef = usePlayerRef()
  const anim = useRef(createCharacterAnim())
  const pos = useRef(new THREE.Vector3(...spawn))
  const attackTimer = useRef(0)
  const swingResolved = useRef(true)
  const lastHealth = useRef(maxHealth)
  const toPlayer = useMemo(() => new THREE.Vector3(), [])

  useFrame((_, rawDt) => {
    const player = playerRef.current
    const g = group.current
    if (!player || !g) return

    const dt = Math.min(rawDt, 0.05)
    const store = useGameStore.getState()
    const world = useCombatWorld.getState()
    const enemy = world.enemies.find((e) => e.id === id)
    if (!enemy) return

    const a = anim.current
    a.hasShield = false
    a.weaponId = 'sword'

    if (enemy.health < lastHealth.current) {
      a.hurtFlash = 0.35
      lastHealth.current = enemy.health
    }

    if (!enemy.alive) {
      if (!a.dead) {
        a.dead = true
        lastHealth.current = 0
      }
      a.moveSpeed = 0
      a.attackTimer = 0
      if (bar.current?.parent) bar.current.parent.visible = false
      return
    }

    if (a.dead) {
      a.dead = false
      pos.current.set(...spawn)
      lastHealth.current = enemy.maxHealth
      if (bar.current?.parent) bar.current.parent.visible = true
    }

    const cd = enemyCooldowns.get(id) ?? 0
    if (cd > 0) enemyCooldowns.set(id, cd - dt)

    toPlayer.subVectors(player.position, pos.current)
    toPlayer.y = 0
    const dist = toPlayer.length()
    if (dist > 0.001) toPlayer.divideScalar(dist)

    let moved = 0
    if (attackTimer.current > 0) {
      attackTimer.current -= dt
      const progress = 1 - attackTimer.current / ATTACK_DURATION
      if (!swingResolved.current && progress >= ATTACK_RELEASE) {
        swingResolved.current = true
        const stillClose = player.position.distanceTo(pos.current) <= ATTACK_RANGE + 0.6
        if (stillClose && !store.isDead) {
          const wasBlocking = store.isBlocking
          store.takeDamage(ATTACK_DAMAGE, wasBlocking)
          const after = useGameStore.getState()
          if (after.isDead) audio.play('death')
          else audio.play(wasBlocking ? 'block' : 'hurt')
        }
      }
      if (attackTimer.current <= 0) {
        attackTimer.current = 0
        enemyCooldowns.set(id, 1.1)
      }
    } else if (dist > ATTACK_RANGE && dist < 20 && !store.isDead) {
      pos.current.addScaledVector(toPlayer, CHASE_SPEED * dt)
      moved = 1
    } else if (dist <= ATTACK_RANGE && (enemyCooldowns.get(id) ?? 0) <= 0 && !store.isDead) {
      attackTimer.current = ATTACK_DURATION
      swingResolved.current = false
      audio.play('swing')
    }

    a.moveSpeed = THREE.MathUtils.damp(a.moveSpeed, moved * 0.55, 10, dt)
    a.attackTimer = attackTimer.current
    a.attackDuration = ATTACK_DURATION

    const flashAt = enemyHitAt.get(id)
    if (flashAt && performance.now() - flashAt < 40) a.hurtFlash = 0.35

    g.position.copy(pos.current)
    if (dist > 0.001 && !store.isDead) {
      g.rotation.y = dampAngle(g.rotation.y, Math.atan2(toPlayer.x, toPlayer.z), 10, dt)
    }
    enemyPositions.set(id, { x: pos.current.x, y: 0, z: pos.current.z })

    if (bar.current) {
      const ratio = Math.max(0.001, enemy.health / enemy.maxHealth)
      bar.current.scale.x = ratio
      bar.current.position.x = -(0.9 - 0.9 * ratio) / 2
    }
  })

  return (
    <group ref={group} position={spawn}>
      <CharacterRig anim={anim} weaponId="sword" hasShield={false} palette={ENEMY_PALETTE} />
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

export function Enemies() {
  const enemies = useCombatWorld((s) => s.enemies)
  return (
    <group>
      {enemies.map((e) => (
        <Enemy key={e.id} id={e.id} maxHealth={e.maxHealth} />
      ))}
    </group>
  )
}

function dampAngle(current: number, target: number, lambda: number, dt: number): number {
  let delta = target - current
  while (delta > Math.PI) delta -= Math.PI * 2
  while (delta < -Math.PI) delta += Math.PI * 2
  return current + delta * (1 - Math.exp(-lambda * dt))
}

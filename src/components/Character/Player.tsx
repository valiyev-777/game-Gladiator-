import { useFrame } from '@react-three/fiber'
import { CapsuleCollider, RigidBody, type RapierRigidBody } from '@react-three/rapier'
import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { CharacterRig, PLAYER_PALETTE } from './CharacterRig'
import {
  consumeEdge,
  isAttackPressed,
  isBlockHeld,
  useInput,
} from '../../systems/input/InputProvider'
import { usePlayerRef } from '../../systems/player/PlayerRef'
import { createCharacterAnim } from '../../systems/player/characterAnim'
import { useGameStore } from '../../store/gameStore'
import { useCombatWorld, type PendingAttack } from '../../store/combatWorld'
import { useNetworkStore } from '../../systems/network/networkStore'
import { WEAPONS } from '../../types/game'
import { audio } from '../../systems/audio/AudioEngine'

const MOVE_SPEED = 5.5
const SPRINT_MULT = 1.6
const JUMP_IMPULSE = 7.4
const DODGE_SPEED = 14
const ATTACK_DURATION = 0.42
const MELEE_RELEASE = 0.42
const RANGED_RELEASE = 0.55
const UP = new THREE.Vector3(0, 1, 0)
const _wish = new THREE.Vector3()
const _dodgeDir = new THREE.Vector3()

export function Player() {
  const body = useRef<RapierRigidBody>(null)
  const visual = usePlayerRef()
  const input = useInput()
  const anim = useRef(createCharacterAnim())

  const grounded = useRef(true)
  const dodgeTimer = useRef(0)
  const attackTimer = useRef(0)
  const cooldown = useRef(0)
  const footTimer = useRef(0)
  const dodgeHeld = useRef(false)
  const jumpHeld = useRef(false)
  const lastRespawnNonce = useRef(0)
  const lastHealth = useRef(100)

  const equippedMain = useGameStore((s) => s.equippedMain)
  const equippedOff = useGameStore((s) => s.equippedOff)
  const spawnPoint = useGameStore((s) => s.spawnPoint)

  useEffect(() => {
    if (!import.meta.env.DEV) return
    Object.assign(window as unknown as Record<string, unknown>, {
      __input: input,
      __game: useGameStore,
      __world: useCombatWorld,
      __player: visual,
    })
  }, [input, visual])

  useFrame((_, rawDt) => {
    const rb = body.current
    const mesh = visual.current
    if (!rb || !mesh) return

    const dt = Math.min(rawDt, 0.05)
    const store = useGameStore.getState()
    const a = anim.current

    a.weaponId = store.equippedMain
    a.hasShield = store.equippedOff === 'shield'

    if (input.inventory) {
      store.toggleInventory()
      audio.play('ui')
    }
    const online = useNetworkStore.getState().mode === 'online'
    if (input.respawn && store.isDead && !online) {
      store.respawn()
      useCombatWorld.getState().respawnEnemies()
      audio.play('ui')
    }
    if (store.respawnNonce !== lastRespawnNonce.current) {
      lastRespawnNonce.current = store.respawnNonce
      rb.setTranslation({ x: spawnPoint[0], y: spawnPoint[1], z: spawnPoint[2] }, true)
      rb.setLinvel({ x: 0, y: 0, z: 0 }, true)
      attackTimer.current = 0
      dodgeTimer.current = 0
      cooldown.current = 0
      lastHealth.current = store.maxHealth
    }
    if (input.weapon1) store.equipMain('sword')
    if (input.weapon2) store.equipMain('axe')
    if (input.weapon3) store.equipMain('spear')
    if (input.weapon4) store.equipMain('bow')
    if (input.weapon5) store.toggleOffhand()

    if (store.health < lastHealth.current) a.hurtFlash = 0.35
    lastHealth.current = store.health

    store.regenStamina(dt, input.sprint && !store.isDead)
    store.pruneEvents(performance.now())

    const pos = rb.translation()
    mesh.position.set(pos.x, pos.y - 0.9, pos.z)

    const camYaw = (mesh.userData.cameraYaw as number) ?? 0
    const camForward = camYaw + Math.PI

    a.dead = store.isDead

    if (store.isDead || store.inventoryOpen) {
      rb.setLinvel({ x: 0, y: rb.linvel().y, z: 0 }, true)
      a.moveSpeed = 0
      a.attackTimer = 0
      a.blocking = false
      attackTimer.current = 0
      if (store.isAttacking) store.setAttacking(false)
      if (store.isBlocking) store.setBlocking(false)
      consumeEdge(input)
      return
    }

    _wish.set(0, 0, 0)
    if (input.forward) _wish.z -= 1
    if (input.back) _wish.z += 1
    if (input.left) _wish.x -= 1
    if (input.right) _wish.x += 1
    const moving = _wish.lengthSq() > 0
    if (moving) {
      _wish.normalize()
      _wish.applyAxisAngle(UP, camYaw)
    }

    // --- Attack (takes priority over blocking) ---
    cooldown.current = Math.max(0, cooldown.current - dt)
    if (attackTimer.current > 0) {
      attackTimer.current -= dt
      if (attackTimer.current <= 0) {
        attackTimer.current = 0
        store.setAttacking(false)
      }
    } else if (isAttackPressed(input) && cooldown.current <= 0 && dodgeTimer.current <= 0) {
      const weapon = WEAPONS[store.equippedMain]
      if (store.spendStamina(weapon.staminaCost)) {
        mesh.rotation.y = camForward
        store.setAttacking(true)
        attackTimer.current = ATTACK_DURATION
        cooldown.current = Math.max(weapon.cooldown, ATTACK_DURATION * 0.85)
        audio.play(weapon.isRanged ? 'bow' : 'swing')

        const releaseFraction = weapon.isRanged ? RANGED_RELEASE : MELEE_RELEASE
        const pending: PendingAttack = {
          weaponId: weapon.id,
          releaseAt: performance.now() + ATTACK_DURATION * releaseFraction * 1000,
        }
        mesh.userData.pendingAttack = pending
      }
    }

    const attacking = attackTimer.current > 0
    const blocking =
      store.equippedOff === 'shield' && isBlockHeld(input) && !attacking
    if (blocking !== store.isBlocking) store.setBlocking(blocking)

    const sprinting = input.sprint && store.stamina > 1 && moving && !attacking && !blocking
    if (sprinting) store.spendStamina(14 * dt)

    let speed = MOVE_SPEED
    if (sprinting) speed *= SPRINT_MULT
    if (blocking) speed *= 0.45
    if (attacking) speed *= 0.35

    const lv = rb.linvel()

    if (dodgeTimer.current > 0) {
      dodgeTimer.current -= dt
      if (dodgeTimer.current <= 0) store.setDodging(false)
    } else if (input.dodge && !dodgeHeld.current && store.spendStamina(22)) {
      dodgeHeld.current = true
      if (moving) _dodgeDir.copy(_wish)
      else _dodgeDir.set(0, 0, -1).applyAxisAngle(UP, camYaw)
      rb.setLinvel(
        { x: _dodgeDir.x * DODGE_SPEED, y: 1.2, z: _dodgeDir.z * DODGE_SPEED },
        true,
      )
      dodgeTimer.current = 0.36
      attackTimer.current = 0
      mesh.userData.pendingAttack = null
      store.setDodging(true)
      store.setAttacking(false)
      store.setInvulnerable(performance.now() + 380)
      store.pushEvent({ kind: 'dodge', position: [pos.x, pos.y - 0.6, pos.z] })
      audio.play('dodge')
    } else {
      rb.setLinvel({ x: _wish.x * speed, y: lv.y, z: _wish.z * speed }, true)
    }
    if (!input.dodge) dodgeHeld.current = false

    a.dodging = dodgeTimer.current > 0
    a.sprinting = sprinting
    a.blocking = blocking
    a.attackTimer = attackTimer.current
    a.attackDuration = ATTACK_DURATION

    const planar = Math.hypot(lv.x, lv.z)
    a.moveSpeed = THREE.MathUtils.clamp(planar / (MOVE_SPEED * SPRINT_MULT), 0, 1)

    mesh.userData.netMoveSpeed = a.moveSpeed
    mesh.userData.netAttackTimer = a.attackTimer
    mesh.userData.netAttackDuration = ATTACK_DURATION
    mesh.userData.netSprinting = sprinting

    // Combat stances aim where the camera looks; free movement faces the input.
    const combatStance = attacking || blocking || store.equippedMain === 'bow' || !moving
    const targetYaw = combatStance ? camForward : Math.atan2(_wish.x, _wish.z)
    mesh.rotation.y = dampAngle(mesh.rotation.y, targetYaw, combatStance ? 18 : 12, dt)

    grounded.current = Math.abs(lv.y) < 0.4 && pos.y < 1.35
    a.airborne = !grounded.current
    mesh.userData.netAirborne = a.airborne

    if (input.jump && !jumpHeld.current && grounded.current) {
      jumpHeld.current = true
      rb.setLinvel({ x: lv.x, y: JUMP_IMPULSE, z: lv.z }, true)
      grounded.current = false
    }
    if (!input.jump) jumpHeld.current = false

    if (moving && grounded.current) {
      footTimer.current -= dt
      if (footTimer.current <= 0) {
        audio.play('footstep')
        footTimer.current = sprinting ? 0.27 : 0.42
      }
    }

    consumeEdge(input)
  })

  return (
    <>
      <RigidBody
        ref={body}
        colliders={false}
        position={spawnPoint}
        enabledRotations={[false, false, false]}
        linearDamping={0.15}
        ccd
      >
        <CapsuleCollider args={[0.45, 0.35]} />
      </RigidBody>

      <group ref={visual}>
        <CharacterRig
          anim={anim}
          weaponId={equippedMain}
          hasShield={equippedOff === 'shield'}
          palette={PLAYER_PALETTE}
        />
      </group>
    </>
  )
}

function dampAngle(current: number, target: number, lambda: number, dt: number): number {
  let delta = target - current
  while (delta > Math.PI) delta -= Math.PI * 2
  while (delta < -Math.PI) delta += Math.PI * 2
  return current + delta * (1 - Math.exp(-lambda * dt))
}

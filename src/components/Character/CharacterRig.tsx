import { useFrame } from '@react-three/fiber'
import { useRef, type RefObject } from 'react'
import * as THREE from 'three'
import { WeaponMesh } from '../Combat/WeaponMesh'
import {
  damp,
  drawCurve,
  swingCurve,
  thrustCurve,
  type CharacterAnim,
} from '../../systems/player/characterAnim'
import type { WeaponId } from '../../types/game'

export interface RigPalette {
  skin: string
  armor: string
  cloth: string
  boots: string
}

export const PLAYER_PALETTE: RigPalette = {
  skin: '#c9a888',
  armor: '#6b7684',
  cloth: '#2f3d4a',
  boots: '#1d2430',
}

export const ENEMY_PALETTE: RigPalette = {
  skin: '#8a6a4c',
  armor: '#4a2f2f',
  cloth: '#33241c',
  boots: '#1a120e',
}

const REST_RIGHT_X = -0.35
const REST_LEFT_X = -0.2
const ARM_R_BASE_Z = 0

/**
 * Procedural humanoid rig. Motion is driven by the mutable `anim` object so
 * gameplay code never triggers React re-renders; only equipment changes do.
 */
export function CharacterRig({
  anim,
  weaponId,
  hasShield,
  palette = PLAYER_PALETTE,
}: {
  anim: RefObject<CharacterAnim>
  weaponId: WeaponId
  hasShield: boolean
  palette?: RigPalette
}) {
  const root = useRef<THREE.Group>(null)
  const torso = useRef<THREE.Group>(null)
  const head = useRef<THREE.Group>(null)
  const armR = useRef<THREE.Group>(null)
  const armL = useRef<THREE.Group>(null)
  const legR = useRef<THREE.Group>(null)
  const legL = useRef<THREE.Group>(null)
  const torsoMat = useRef<THREE.MeshStandardMaterial>(null)
  const phase = useRef(0)

  const isBow = weaponId === 'bow'
  const isSpear = weaponId === 'spear'

  useFrame((state, rawDt) => {
    const a = anim.current
    if (!a || !root.current) return
    const dt = Math.min(rawDt, 0.05)
    const t = state.clock.elapsedTime

    if (a.dead) {
      root.current.rotation.x = damp(root.current.rotation.x, Math.PI / 2, 8, dt)
      root.current.rotation.z = damp(root.current.rotation.z, 0.25, 6, dt)
      root.current.position.y = damp(root.current.position.y, 0.34, 8, dt)
      return
    }

    root.current.rotation.x = damp(root.current.rotation.x, 0, 12, dt)
    root.current.rotation.z = damp(root.current.rotation.z, 0, 12, dt)
    root.current.position.y = damp(root.current.position.y, 0, 12, dt)

    const speed = a.moveSpeed
    phase.current += dt * (a.sprinting ? 13 : 9) * Math.max(speed, 0.0001)

    const stride = Math.sin(phase.current) * 0.62 * speed
    const lift = Math.abs(Math.cos(phase.current)) * 0.1 * speed

    if (legR.current && legL.current) {
      const tuck = a.airborne ? 0.5 : 0
      legR.current.rotation.x = damp(legR.current.rotation.x, stride - tuck, 18, dt)
      legL.current.rotation.x = damp(legL.current.rotation.x, -stride - tuck * 0.6, 18, dt)
    }

    const p = a.attackTimer > 0 ? 1 - a.attackTimer / a.attackDuration : 0
    const attacking = p > 0

    if (torso.current) {
      const bob = lift * 0.4 + Math.sin(t * 1.6) * 0.012
      torso.current.position.y = damp(torso.current.position.y, bob, 12, dt)

      const lunge = attacking && isSpear ? thrustCurve(p) * 0.3 : 0
      torso.current.position.z = damp(torso.current.position.z, lunge, 24, dt)

      const lean = a.dodging ? 0.38 : speed * (a.sprinting ? 0.24 : 0.1)
      torso.current.rotation.x = damp(torso.current.rotation.x, lean, 10, dt)

      const twist = attacking && !isSpear && !isBow ? swingCurve(p) * 0.3 : 0
      torso.current.rotation.y = damp(torso.current.rotation.y, twist, 22, dt)
    }

    if (head.current) {
      head.current.rotation.y = damp(head.current.rotation.y, Math.sin(t * 0.7) * 0.08, 4, dt)
    }

    // Weapon arm
    if (armR.current) {
      let x = REST_RIGHT_X - stride * 0.45
      let z = 0
      let posZ = ARM_R_BASE_Z

      if (attacking) {
        if (isSpear) {
          x = -0.95
          posZ = ARM_R_BASE_Z + thrustCurve(p) * 0.5
        } else if (isBow) {
          x = -1.25
          posZ = ARM_R_BASE_Z - drawCurve(p) * 0.3
        } else {
          x = REST_RIGHT_X + swingCurve(p)
          z = swingCurve(p) * -0.32
        }
        armR.current.rotation.x = x
        armR.current.rotation.z = z
        armR.current.position.z = posZ
      } else {
        if (a.blocking) {
          x = -0.2
          z = -0.28
        } else if (isBow) {
          x = -1.0
        } else if (isSpear) {
          x = -0.75
        }
        armR.current.rotation.x = damp(armR.current.rotation.x, x, 12, dt)
        armR.current.rotation.z = damp(armR.current.rotation.z, z, 12, dt)
        armR.current.position.z = damp(armR.current.position.z, ARM_R_BASE_Z, 14, dt)
      }
    }

    // Shield / bow arm
    if (armL.current) {
      let x = REST_LEFT_X + stride * 0.45
      let y = hasShield || isBow ? 0.35 : 0
      let z = 0

      if (isBow) {
        x = -1.4
        y = 0.1
      } else if (a.blocking) {
        x = -1.25
        y = 0.08
        z = -0.3
      } else if (attacking && !isSpear) {
        x = REST_LEFT_X - swingCurve(p) * 0.22
      }

      armL.current.rotation.x = damp(armL.current.rotation.x, x, 14, dt)
      armL.current.rotation.y = damp(armL.current.rotation.y, y, 14, dt)
      armL.current.rotation.z = damp(armL.current.rotation.z, z, 14, dt)
    }

    if (torsoMat.current) {
      if (a.hurtFlash > 0) {
        a.hurtFlash = Math.max(0, a.hurtFlash - dt)
        torsoMat.current.emissive.setRGB(a.hurtFlash * 2.5, 0, 0)
      } else if (torsoMat.current.emissive.r !== 0) {
        torsoMat.current.emissive.setRGB(0, 0, 0)
      }
    }
  })

  return (
    <group ref={root}>
      <group ref={torso}>
        <mesh position={[0, 1.08, 0]} castShadow>
          <boxGeometry args={[0.56, 0.68, 0.32]} />
          <meshStandardMaterial
            ref={torsoMat}
            color={palette.armor}
            metalness={0.45}
            roughness={0.45}
          />
        </mesh>
        <mesh position={[0, 0.72, 0]} castShadow>
          <boxGeometry args={[0.5, 0.22, 0.3]} />
          <meshStandardMaterial color={palette.cloth} roughness={0.85} />
        </mesh>
        <mesh position={[-0.36, 1.32, 0]} castShadow>
          <sphereGeometry args={[0.15, 8, 8]} />
          <meshStandardMaterial color={palette.armor} metalness={0.5} roughness={0.4} />
        </mesh>
        <mesh position={[0.36, 1.32, 0]} castShadow>
          <sphereGeometry args={[0.15, 8, 8]} />
          <meshStandardMaterial color={palette.armor} metalness={0.5} roughness={0.4} />
        </mesh>

        <group ref={head} position={[0, 1.58, 0]}>
          <mesh castShadow>
            <sphereGeometry args={[0.24, 12, 12]} />
            <meshStandardMaterial color={palette.skin} roughness={0.7} />
          </mesh>
          <mesh position={[0, 0.08, 0]} castShadow>
            <cylinderGeometry args={[0.26, 0.26, 0.2, 10]} />
            <meshStandardMaterial color={palette.armor} metalness={0.55} roughness={0.35} />
          </mesh>
          <mesh position={[0, -0.02, 0.22]}>
            <boxGeometry args={[0.26, 0.06, 0.06]} />
            <meshStandardMaterial color="#100d0b" />
          </mesh>
        </group>

        <group ref={armR} position={[0.36, 1.26, 0]} rotation={[REST_RIGHT_X, 0, 0]}>
          <mesh position={[0, -0.24, 0]} castShadow>
            <boxGeometry args={[0.15, 0.48, 0.15]} />
            <meshStandardMaterial color={palette.armor} metalness={0.4} roughness={0.5} />
          </mesh>
          <mesh position={[0, -0.5, 0]} castShadow>
            <sphereGeometry args={[0.09, 8, 8]} />
            <meshStandardMaterial color={palette.skin} roughness={0.75} />
          </mesh>
          <group position={[0, -0.56, 0]} rotation={[0.95, 0, 0]}>
            {isBow ? null : <WeaponMesh id={weaponId} />}
          </group>
        </group>

        <group ref={armL} position={[-0.36, 1.26, 0]} rotation={[REST_LEFT_X, 0.35, 0]}>
          <mesh position={[0, -0.24, 0]} castShadow>
            <boxGeometry args={[0.15, 0.48, 0.15]} />
            <meshStandardMaterial color={palette.armor} metalness={0.4} roughness={0.5} />
          </mesh>
          <mesh position={[0, -0.5, 0]} castShadow>
            <sphereGeometry args={[0.09, 8, 8]} />
            <meshStandardMaterial color={palette.skin} roughness={0.75} />
          </mesh>
          <group position={[0, -0.56, 0]} rotation={[0.6, 0, 0]}>
            {isBow && <WeaponMesh id="bow" />}
            {!isBow && hasShield && <WeaponMesh id="shield" />}
          </group>
        </group>
      </group>

      <group ref={legR} position={[0.16, 0.66, 0]}>
        <mesh position={[0, -0.28, 0]} castShadow>
          <boxGeometry args={[0.18, 0.56, 0.18]} />
          <meshStandardMaterial color={palette.cloth} roughness={0.85} />
        </mesh>
        <mesh position={[0, -0.58, 0.03]} castShadow>
          <boxGeometry args={[0.2, 0.14, 0.28]} />
          <meshStandardMaterial color={palette.boots} roughness={0.9} />
        </mesh>
      </group>
      <group ref={legL} position={[-0.16, 0.66, 0]}>
        <mesh position={[0, -0.28, 0]} castShadow>
          <boxGeometry args={[0.18, 0.56, 0.18]} />
          <meshStandardMaterial color={palette.cloth} roughness={0.85} />
        </mesh>
        <mesh position={[0, -0.58, 0.03]} castShadow>
          <boxGeometry args={[0.2, 0.14, 0.28]} />
          <meshStandardMaterial color={palette.boots} roughness={0.9} />
        </mesh>
      </group>
    </group>
  )
}

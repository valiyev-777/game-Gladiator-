import { useMemo } from 'react'
import * as THREE from 'three'
import type { WeaponId } from '../../types/game'

const METAL = '#8a93a0'
const DARK = '#2a2420'
const WOOD = '#6b4a2e'
const LEATHER = '#4a3428'
const BRONZE = '#b08d57'

/**
 * All weapons are modelled in grip space: origin sits in the hand,
 * the business end points along +Y.
 */
export function WeaponMesh({ id }: { id: WeaponId }) {
  switch (id) {
    case 'sword':
      return (
        <group>
          <mesh position={[0, 0.62, 0]} castShadow>
            <boxGeometry args={[0.09, 1.05, 0.035]} />
            <meshStandardMaterial color={METAL} metalness={0.85} roughness={0.22} />
          </mesh>
          <mesh position={[0, 1.18, 0]} castShadow>
            <coneGeometry args={[0.055, 0.16, 4]} />
            <meshStandardMaterial color={METAL} metalness={0.85} roughness={0.22} />
          </mesh>
          <mesh position={[0, 0.09, 0]} castShadow>
            <boxGeometry args={[0.3, 0.06, 0.09]} />
            <meshStandardMaterial color={BRONZE} metalness={0.7} roughness={0.35} />
          </mesh>
          <mesh position={[0, -0.09, 0]} castShadow>
            <cylinderGeometry args={[0.045, 0.045, 0.26, 6]} />
            <meshStandardMaterial color={LEATHER} roughness={0.85} />
          </mesh>
          <mesh position={[0, -0.24, 0]}>
            <sphereGeometry args={[0.06, 8, 8]} />
            <meshStandardMaterial color={BRONZE} metalness={0.7} roughness={0.4} />
          </mesh>
        </group>
      )

    case 'axe':
      return (
        <group>
          <mesh position={[0, 0.35, 0]} castShadow>
            <cylinderGeometry args={[0.042, 0.05, 1.0, 6]} />
            <meshStandardMaterial color={WOOD} roughness={0.85} />
          </mesh>
          <mesh position={[0.16, 0.76, 0]} castShadow>
            <boxGeometry args={[0.3, 0.42, 0.07]} />
            <meshStandardMaterial color={METAL} metalness={0.8} roughness={0.28} />
          </mesh>
          <mesh position={[0.32, 0.76, 0]} castShadow>
            <boxGeometry args={[0.06, 0.5, 0.05]} />
            <meshStandardMaterial color="#c9ced6" metalness={0.9} roughness={0.15} />
          </mesh>
          <mesh position={[0, 0.82, 0]}>
            <cylinderGeometry args={[0.06, 0.06, 0.16, 6]} />
            <meshStandardMaterial color={DARK} roughness={0.7} />
          </mesh>
        </group>
      )

    case 'spear':
      return (
        <group>
          <mesh position={[0, 0.75, 0]} castShadow>
            <cylinderGeometry args={[0.035, 0.04, 2.2, 6]} />
            <meshStandardMaterial color={WOOD} roughness={0.85} />
          </mesh>
          <mesh position={[0, 1.95, 0]} castShadow>
            <coneGeometry args={[0.085, 0.4, 5]} />
            <meshStandardMaterial color={METAL} metalness={0.85} roughness={0.22} />
          </mesh>
          <mesh position={[0, 1.72, 0]}>
            <cylinderGeometry args={[0.055, 0.055, 0.1, 6]} />
            <meshStandardMaterial color={BRONZE} metalness={0.7} roughness={0.4} />
          </mesh>
        </group>
      )

    case 'bow':
      return <BowMesh />

    case 'shield':
      return (
        <group rotation={[Math.PI / 2, 0, 0]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.44, 0.44, 0.07, 10]} />
            <meshStandardMaterial color="#5c1f1f" metalness={0.2} roughness={0.55} />
          </mesh>
          <mesh position={[0, 0.045, 0]}>
            <cylinderGeometry args={[0.17, 0.17, 0.06, 10]} />
            <meshStandardMaterial color={BRONZE} metalness={0.75} roughness={0.3} />
          </mesh>
          <mesh position={[0, -0.06, 0]}>
            <boxGeometry args={[0.1, 0.06, 0.3]} />
            <meshStandardMaterial color={DARK} roughness={0.8} />
          </mesh>
        </group>
      )

    default:
      return null
  }
}

function BowMesh() {
  const limb = useMemo(() => {
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(0, -0.6, 0),
      new THREE.Vector3(-0.34, 0, 0),
      new THREE.Vector3(0, 0.6, 0),
    )
    return new THREE.TubeGeometry(curve, 14, 0.028, 5, false)
  }, [])

  return (
    <group>
      <mesh geometry={limb} castShadow>
        <meshStandardMaterial color={WOOD} roughness={0.8} />
      </mesh>
      <mesh>
        <cylinderGeometry args={[0.045, 0.045, 0.22, 6]} />
        <meshStandardMaterial color={LEATHER} roughness={0.85} />
      </mesh>
      <mesh position={[0.005, 0, 0]}>
        <cylinderGeometry args={[0.008, 0.008, 1.2, 4]} />
        <meshStandardMaterial color="#d9c7a3" roughness={0.6} />
      </mesh>
    </group>
  )
}

export function ArrowMesh() {
  return (
    <group>
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.013, 0.013, 0.68, 5]} />
        <meshStandardMaterial color={WOOD} roughness={0.8} />
      </mesh>
      <mesh position={[0.4, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
        <coneGeometry args={[0.038, 0.13, 4]} />
        <meshStandardMaterial color={METAL} metalness={0.85} roughness={0.25} />
      </mesh>
      <mesh position={[-0.3, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <boxGeometry args={[0.02, 0.1, 0.09]} />
        <meshStandardMaterial color="#d8d2c4" roughness={0.7} />
      </mesh>
    </group>
  )
}

import { useMemo } from 'react'
import * as THREE from 'three'
import { RigidBody, CuboidCollider } from '@react-three/rapier'

const STONE = '#6d6358'
const STONE_DARK = '#3f3a34'
const SAND = '#8a7a62'
const BANNER = '#7a1f1f'
const TORCH = '#ffb347'

function TorusRing({
  radius,
  tube,
  y,
  color,
}: {
  radius: number
  tube: number
  y: number
  color: string
}) {
  return (
    <mesh position={[0, y, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow castShadow>
      <torusGeometry args={[radius, tube, 8, 48]} />
      <meshStandardMaterial color={color} roughness={0.9} metalness={0.05} />
    </mesh>
  )
}

function Pillar({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 2.2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.55, 0.7, 4.4, 8]} />
        <meshStandardMaterial color={STONE} roughness={0.92} />
      </mesh>
      <mesh position={[0, 4.5, 0]} castShadow>
        <boxGeometry args={[1.5, 0.35, 1.5]} />
        <meshStandardMaterial color={STONE_DARK} roughness={0.9} />
      </mesh>
      <RigidBody type="fixed" colliders={false} position={[0, 2.2, 0]}>
        <CuboidCollider args={[0.6, 2.2, 0.6]} />
      </RigidBody>
    </group>
  )
}

function Torch({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.4, 0]}>
        <cylinderGeometry args={[0.05, 0.07, 0.8, 6]} />
        <meshStandardMaterial color="#3b2a1d" />
      </mesh>
      <mesh position={[0, 0.9, 0]}>
        <sphereGeometry args={[0.12, 8, 8]} />
        <meshStandardMaterial
          color={TORCH}
          emissive={TORCH}
          emissiveIntensity={2.2}
          toneMapped={false}
        />
      </mesh>
      <pointLight
        position={[0, 1.0, 0]}
        intensity={8}
        distance={12}
        color="#ff9944"
        castShadow={false}
      />
    </group>
  )
}

export function Arena() {
  const wallSegments = useMemo(() => {
    const items: { pos: [number, number, number]; rot: number }[] = []
    const count = 24
    const radius = 18
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2
      items.push({
        pos: [Math.cos(a) * radius, 2.2, Math.sin(a) * radius],
        rot: -a,
      })
    }
    return items
  }, [])

  const pillars = useMemo(() => {
    const items: [number, number, number][] = []
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8
      items.push([Math.cos(a) * 12.5, 0, Math.sin(a) * 12.5])
    }
    return items
  }, [])

  const groundMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: SAND,
        roughness: 0.95,
        metalness: 0.02,
      }),
    [],
  )

  return (
    <group>
      {/* Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <circleGeometry args={[20, 48]} />
        <primitive object={groundMat} attach="material" />
      </mesh>
      <RigidBody type="fixed" colliders={false} position={[0, -0.5, 0]}>
        <CuboidCollider args={[22, 0.5, 22]} />
      </RigidBody>

      <TorusRing radius={19.2} tube={0.55} y={0.4} color={STONE_DARK} />
      <TorusRing radius={10} tube={0.2} y={0.05} color="#5c5348" />
      <TorusRing radius={5} tube={0.15} y={0.05} color="#6a5f52" />

      {/* Outer walls */}
      {wallSegments.map((w, i) => (
        <group key={i} position={w.pos} rotation={[0, w.rot, 0]}>
          <mesh position={[0, 0, 0]} castShadow receiveShadow>
            <boxGeometry args={[4.8, 4.4, 1.2]} />
            <meshStandardMaterial color={i % 2 === 0 ? STONE : STONE_DARK} roughness={0.93} />
          </mesh>
          <mesh position={[0, 2.5, 0.1]}>
            <boxGeometry args={[1.2, 1.6, 0.2]} />
            <meshStandardMaterial color={BANNER} roughness={0.8} />
          </mesh>
          <RigidBody type="fixed" colliders={false}>
            <CuboidCollider args={[2.4, 2.2, 0.6]} />
          </RigidBody>
        </group>
      ))}

      {pillars.map((p, i) => (
        <Pillar key={i} position={p} />
      ))}

      {pillars.map((p, i) => (
        <Torch key={`t${i}`} position={[p[0] * 0.92, 3.6, p[2] * 0.92]} />
      ))}

      {/* Center dais */}
      <mesh position={[0, 0.15, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[3.2, 3.5, 0.3, 16]} />
        <meshStandardMaterial color={STONE} roughness={0.9} />
      </mesh>
      <RigidBody type="fixed" colliders={false} position={[0, 0.15, 0]}>
        <CuboidCollider args={[3.2, 0.15, 3.2]} />
      </RigidBody>

      {/* Gate arch */}
      <group position={[0, 0, 17.5]}>
        <mesh position={[-2.2, 2.2, 0]} castShadow>
          <boxGeometry args={[1.2, 4.4, 1.4]} />
          <meshStandardMaterial color={STONE_DARK} roughness={0.9} />
        </mesh>
        <mesh position={[2.2, 2.2, 0]} castShadow>
          <boxGeometry args={[1.2, 4.4, 1.4]} />
          <meshStandardMaterial color={STONE_DARK} roughness={0.9} />
        </mesh>
        <mesh position={[0, 4.5, 0]} castShadow>
          <boxGeometry args={[5.6, 1.0, 1.6]} />
          <meshStandardMaterial color={STONE} roughness={0.9} />
        </mesh>
      </group>
    </group>
  )
}

export function ArenaLighting() {
  return (
    <>
      <color attach="background" args={['#16120f']} />
      <fog attach="fog" args={['#16120f', 22, 55]} />
      <ambientLight intensity={0.28} color="#c4b8a5" />
      <hemisphereLight args={['#6e7f9a', '#3a2e22', 0.45]} />
      <directionalLight
        castShadow
        position={[12, 22, 8]}
        intensity={2.1}
        color="#ffd6a8"
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-far={60}
        shadow-camera-left={-25}
        shadow-camera-right={25}
        shadow-camera-top={25}
        shadow-camera-bottom={-25}
        shadow-bias={-0.0002}
      />
      <directionalLight position={[-10, 8, -12]} intensity={0.35} color="#6a7cff" />
    </>
  )
}

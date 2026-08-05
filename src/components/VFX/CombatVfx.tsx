import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useGameStore } from '../../store/gameStore'

export function CombatVfx() {
  const events = useGameStore((s) => s.combatEvents)
  return (
    <group>
      {events.map((e) => (
        <Burst key={e.id} kind={e.kind} position={e.position} born={e.createdAt} />
      ))}
    </group>
  )
}

function Burst({
  kind,
  position,
  born,
}: {
  kind: string
  position: [number, number, number]
  born: number
}) {
  const points = useRef<THREE.Points>(null)
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry()
    const count = kind === 'death' ? 40 : 18
    const positions = new Float32Array(count * 3)
    const velocities: THREE.Vector3[] = []
    for (let i = 0; i < count; i++) {
      positions[i * 3] = 0
      positions[i * 3 + 1] = 0
      positions[i * 3 + 2] = 0
      velocities.push(
        new THREE.Vector3(
          (Math.random() - 0.5) * 4,
          Math.random() * 3 + 0.5,
          (Math.random() - 0.5) * 4,
        ),
      )
    }
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    ;(g as THREE.BufferGeometry & { userData: { velocities: THREE.Vector3[] } }).userData = {
      velocities,
    }
    return g
  }, [kind])

  const color =
    kind === 'block' ? '#d4c08c' : kind === 'dodge' ? '#8ecbff' : kind === 'death' ? '#555' : '#ff5a3a'

  useFrame(() => {
    if (!points.current) return
    const age = (performance.now() - born) / 1000
    const attr = geo.getAttribute('position') as THREE.BufferAttribute
    const velocities = (
      geo as THREE.BufferGeometry & { userData: { velocities: THREE.Vector3[] } }
    ).userData.velocities
    for (let i = 0; i < velocities.length; i++) {
      attr.setXYZ(
        i,
        velocities[i].x * age,
        velocities[i].y * age - 2 * age * age,
        velocities[i].z * age,
      )
    }
    attr.needsUpdate = true
    const mat = points.current.material as THREE.PointsMaterial
    mat.opacity = Math.max(0, 1 - age * 1.6)
    mat.size = 0.12 + age * 0.05
  })

  return (
    <points ref={points} position={position} geometry={geo}>
      <pointsMaterial color={color} size={0.14} transparent depthWrite={false} />
    </points>
  )
}

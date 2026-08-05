import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { usePlayerRef } from '../../systems/player/PlayerRef'
import { useInput } from '../../systems/input/InputProvider'
import { useNetworkStore } from '../../systems/network/networkStore'

const SENSITIVITY = 0.0026
const TOUCH_SENSITIVITY = 0.0042
const RADIUS = 5.4
const LOOK_HEIGHT = 1.35
const MIN_PITCH = 0.45
const MAX_PITCH = 1.5

const _spherical = new THREE.Spherical(RADIUS, 1.1, 0)
const _camPos = new THREE.Vector3()
const _lookAt = new THREE.Vector3()

export function ThirdPersonCamera() {
  const playerRef = usePlayerRef()
  const input = useInput()
  const { camera } = useThree()
  const playerIndex = useNetworkStore((s) => s.playerIndex)
  const matchId = useNetworkStore((s) => s.matchId)
  const yaw = useRef(playerIndex === 1 ? Math.PI : 0)
  const pitch = useRef(1.1)

  useEffect(() => {
    yaw.current = playerIndex === 1 ? Math.PI : 0
    pitch.current = 1.1
  }, [matchId, playerIndex])

  useEffect(() => {
    camera.near = 0.1
    camera.far = 90
    camera.updateProjectionMatrix()
  }, [camera])

  useFrame((_, rawDt) => {
    const player = playerRef.current
    if (!player) return
    const dt = Math.min(rawDt, 0.05)
    const sens =
      'ontouchstart' in window || navigator.maxTouchPoints > 0
        ? TOUCH_SENSITIVITY
        : SENSITIVITY

    yaw.current -= input.lookDeltaX * sens
    pitch.current = THREE.MathUtils.clamp(
      pitch.current - input.lookDeltaY * sens,
      MIN_PITCH,
      MAX_PITCH,
    )
    input.lookDeltaX = 0
    input.lookDeltaY = 0

    player.userData.cameraYaw = yaw.current

    _spherical.set(RADIUS, pitch.current, yaw.current)
    _camPos.setFromSpherical(_spherical)
    _camPos.add(player.position)
    _camPos.y = Math.max(_camPos.y, player.position.y + 0.6)

    camera.position.lerp(_camPos, 1 - Math.exp(-14 * dt))

    _lookAt.copy(player.position)
    _lookAt.y += LOOK_HEIGHT
    camera.lookAt(_lookAt)
  })

  return null
}

import { Canvas } from '@react-three/fiber'
import { Physics } from '@react-three/rapier'
import { Suspense, useEffect, useMemo } from 'react'
import { Arena, ArenaLighting } from './components/Arena/Arena'
import { Player } from './components/Character/Player'
import { Enemies } from './components/Character/Enemies'
import { RemotePlayer } from './components/Character/RemotePlayer'
import { ThirdPersonCamera } from './components/Camera/ThirdPersonCamera'
import { CombatSystem } from './components/Combat/CombatSystem'
import { CombatVfx } from './components/VFX/CombatVfx'
import { HUD } from './components/UI/HUD'
import { PointerLockOverlay } from './components/UI/PointerLockOverlay'
import { Lobby } from './components/UI/Lobby'
import { MatchOverlay } from './components/UI/MatchOverlay'
import { TouchControls, isTouchPrimary } from './components/UI/TouchControls'
import { InputProvider } from './systems/input/InputProvider'
import { PlayerRefProvider } from './systems/player/PlayerRef'
import { NetworkSync } from './systems/network/NetworkSync'
import { useNetworkStore } from './systems/network/networkStore'
import { useCombatWorld } from './store/combatWorld'
import './index.css'

function Scene({ online }: { online: boolean }) {
  return (
    <>
      <ArenaLighting />
      <Physics gravity={[0, -18, 0]} timeStep="vary">
        <Arena />
        <Player />
        {online ? <RemotePlayer /> : <Enemies />}
        <CombatSystem />
      </Physics>
      <ThirdPersonCamera />
      <CombatVfx />
      {online && <NetworkSync />}
    </>
  )
}

function GameView() {
  const mode = useNetworkStore((s) => s.mode)
  const phase = useNetworkStore((s) => s.phase)
  const matchId = useNetworkStore((s) => s.matchId)
  const online = mode === 'online'
  const active = phase === 'playing' || phase === 'ended'
  const touch = useMemo(() => isTouchPrimary(), [])

  useEffect(() => {
    if (online && active) {
      useCombatWorld.setState({ enemies: [], arrows: [] })
    }
  }, [online, active, matchId])

  if (!active || !mode) return null

  return (
    <>
      <div className="app-shell">
        <Canvas
          key={`match-${matchId}-${mode}`}
          shadows={!touch}
          dpr={touch ? [1, 1.25] : [1, 1.5]}
          camera={{ fov: 60, near: 0.1, far: 90, position: [0, 4, 12] }}
          gl={{
            antialias: !touch,
            powerPreference: 'high-performance',
            stencil: false,
          }}
        >
          <Suspense fallback={null}>
            <Scene online={online} />
          </Suspense>
        </Canvas>
        <HUD />
        <PointerLockOverlay />
        <TouchControls enabled={active} />
        <MatchOverlay />
      </div>
    </>
  )
}

export default function App() {
  return (
    <InputProvider>
      <PlayerRefProvider>
        <Lobby />
        <GameView />
      </PlayerRefProvider>
    </InputProvider>
  )
}

import { useGameStore } from '../../store/gameStore'
import { useCombatWorld } from '../../store/combatWorld'
import { useNetworkStore } from '../../systems/network/networkStore'
import { WEAPONS, type WeaponId } from '../../types/game'
import './hud.css'

const HOTBAR: WeaponId[] = ['sword', 'axe', 'spear', 'bow', 'shield']

export function HUD() {
  const health = useGameStore((s) => s.health)
  const maxHealth = useGameStore((s) => s.maxHealth)
  const stamina = useGameStore((s) => s.stamina)
  const maxStamina = useGameStore((s) => s.maxStamina)
  const equippedMain = useGameStore((s) => s.equippedMain)
  const equippedOff = useGameStore((s) => s.equippedOff)
  const inventoryOpen = useGameStore((s) => s.inventoryOpen)
  const inventory = useGameStore((s) => s.inventory)
  const isDead = useGameStore((s) => s.isDead)
  const isBlocking = useGameStore((s) => s.isBlocking)
  const isAttacking = useGameStore((s) => s.isAttacking)
  const killCount = useGameStore((s) => s.killCount)
  const equipMain = useGameStore((s) => s.equipMain)
  const toggleOffhand = useGameStore((s) => s.toggleOffhand)
  const respawn = useGameStore((s) => s.respawn)
  const respawnEnemies = useCombatWorld((s) => s.respawnEnemies)
  const mode = useNetworkStore((s) => s.mode)
  const roomCode = useNetworkStore((s) => s.roomCode)
  const online = mode === 'online'

  return (
    <div className="hud-root">
      <div className="crosshair" />

      <div className="bars">
        <div className="bar-row">
          <span>HP</span>
          <div className="bar">
            <div className="bar-fill hp" style={{ width: `${(health / maxHealth) * 100}%` }} />
          </div>
        </div>
        <div className="bar-row">
          <span>ST</span>
          <div className="bar">
            <div
              className="bar-fill st"
              style={{ width: `${(stamina / maxStamina) * 100}%` }}
            />
          </div>
        </div>
      </div>

      <div className="hotbar">
        {HOTBAR.map((id, i) => {
          const active =
            id === 'shield' ? equippedOff === 'shield' : equippedMain === id
          return (
            <button
              key={id}
              className={`slot ${active ? 'active' : ''}`}
              type="button"
              onClick={() => (id === 'shield' ? toggleOffhand() : equipMain(id))}
            >
              <kbd>{i + 1}</kbd>
              <span>{WEAPONS[id].name}</span>
            </button>
          )
        })}
      </div>

      <div className="meta">
        {online ? (
          <>
            <div>1 vs 1 · xona {roomCode}</div>
            <div className="hint">Raqibni yiqit — g‘alaba. Keyin yana o‘ynashing mumkin.</div>
          </>
        ) : (
          <>
            <div>Jangchi o‘ldirildi: {killCount}</div>
            <div className="hint desktop-only">
              WASD · Shift sprint · Space sakrash · Q dodge · LMB/E hujum · RMB/F himoya · I inventar
            </div>
            <div className="hint mobile-only">Chap: yurish · O‘ng: kamera · Hujum/Himoya tugmalari</div>
          </>
        )}
      </div>

      {(isBlocking || isAttacking) && (
        <div className={`stance ${isBlocking ? 'blocking' : 'attacking'}`}>
          {isBlocking ? 'HIMOYA' : 'HUJUM'}
        </div>
      )}

      {inventoryOpen && (
        <div className="inventory">
          <h2>Inventar / Jihoz</h2>
          <ul>
            {inventory.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() =>
                    item.id === 'shield' ? toggleOffhand() : equipMain(item.id)
                  }
                >
                  {WEAPONS[item.id].name} ×{item.quantity}
                  {item.id === equippedMain || item.id === equippedOff ? ' ✓' : ''}
                </button>
              </li>
            ))}
          </ul>
          <p>Asosiy: {WEAPONS[equippedMain].name}</p>
          <p>Qo‘shimcha: {equippedOff ? WEAPONS[equippedOff].name : '—'}</p>
        </div>
      )}

      {isDead && !online && (
        <div className="death">
          <h1>Halok bo‘ldingiz</h1>
          <p>Qayta tug‘ilish uchun R bosing</p>
          <button
            type="button"
            onClick={() => {
              respawn()
              respawnEnemies()
            }}
          >
            Respawn
          </button>
        </div>
      )}
    </div>
  )
}

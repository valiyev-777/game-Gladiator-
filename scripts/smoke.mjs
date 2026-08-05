/**
 * Headless smoke test: boots the game page, drives input and asserts that
 * attacking, blocking, weapon switching and damage actually happen.
 * Software rendering is slow, so every assertion polls instead of sleeping.
 *
 * Usage: node scripts/smoke.mjs [url]
 */
import puppeteer from 'puppeteer-core'

const URL = process.argv[2] ?? 'http://127.0.0.1:5173/'
const errors = []

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: 'new',
  args: [
    '--no-sandbox',
    '--enable-unsafe-swiftshader',
    '--use-gl=swiftshader',
    '--window-size=1280,720',
  ],
})

try {
  await run()
  if (errors.length) {
    console.error('\nRUNTIME ERRORS:')
    for (const e of errors.slice(0, 20)) console.error(' -', e)
    process.exit(1)
  }
  console.log('\nSMOKE TEST PASSED')
} catch (err) {
  console.error('\nFAIL:', err.message)
  if (errors.length) {
    console.error('runtime errors:')
    for (const e of errors.slice(0, 20)) console.error(' -', e)
  }
  process.exitCode = 1
} finally {
  await browser.close()
}

async function run() {
  const page = await browser.newPage()
  await page.setViewport({ width: 1280, height: 720 })
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`)
  })

  await page.goto(URL, { waitUntil: 'domcontentloaded', timeout: 60000 })
  await page.waitForSelector('canvas', { timeout: 30000 })

  const read = () =>
    page.evaluate(() => {
      const g = window.__game?.getState?.()
      const w = window.__world?.getState?.()
      return {
        hasHooks: Boolean(g && w),
        health: g?.health,
        stamina: Math.round(g?.stamina ?? -1),
        isAttacking: g?.isAttacking,
        isBlocking: g?.isBlocking,
        weapon: g?.equippedMain,
        kills: g?.killCount,
        enemyHp: w?.enemies.map((e) => e.health),
        arrows: w?.arrows.length,
      }
    })

  const until = async (label, predicate, timeout = 15000) => {
    const deadline = Date.now() + timeout
    let last
    while (Date.now() < deadline) {
      last = await read()
      if (predicate(last)) return last
      await wait(120)
    }
    throw new Error(`${label} — oxirgi holat: ${JSON.stringify(last)}`)
  }

  await until('o‘yin yuklanmadi', (s) => s.hasHooks, 30000)
  const boot = await read()
  log('boot', boot)

  const overlay = await page.$('.lock-overlay')
  if (!overlay) throw new Error('start overlay topilmadi')
  await overlay.click()
  await until('overlay yopilmadi', async () => !(await page.$('.lock-overlay')), 5000).catch(
    () => undefined,
  )

  // --- Attack via left mouse button ---
  await page.mouse.down({ button: 'left' })
  const firstSwing = await until('LMB hujumni boshlamadi', (s) => s.isAttacking, 8000)
  if (firstSwing.stamina >= boot.stamina) throw new Error('hujum stamina sarflamadi')
  await page.mouse.up({ button: 'left' })
  await until('hujum tugamadi', (s) => !s.isAttacking, 15000)
  log('lmb attack', await read())

  // --- Attack via E ---
  await page.keyboard.press('KeyE')
  await until('E hujumni boshlamadi', (s) => s.isAttacking, 8000)
  await until('E hujumi tugamadi', (s) => !s.isAttacking, 15000)

  // --- Block via F ---
  await page.keyboard.down('KeyF')
  await until('F himoyani yoqmadi', (s) => s.isBlocking, 8000)
  await page.keyboard.up('KeyF')
  await until('F qo‘yib yuborilgach himoya o‘chmadi', (s) => !s.isBlocking, 8000)

  // --- Block via right mouse button ---
  await page.mouse.down({ button: 'right' })
  await until('RMB himoyani yoqmadi', (s) => s.isBlocking, 8000)
  await page.mouse.up({ button: 'right' })
  await until('RMB qo‘yib yuborilgach himoya o‘chmadi', (s) => !s.isBlocking, 8000)
  log('block ok', await read())

  // --- Melee damage: walk into the arena and keep swinging ---
  await page.keyboard.down('KeyW')
  await wait(2500)
  await page.keyboard.up('KeyW')

  let swinging = true
  const swingLoop = (async () => {
    while (swinging) {
      await page.mouse.down({ button: 'left' })
      await wait(90)
      await page.mouse.up({ button: 'left' })
      await wait(350)
    }
  })()

  const hurtEnemy = await until(
    'dushmanga zarar yetmadi',
    (s) => s.enemyHp.some((hp, i) => hp < boot.enemyHp[i]),
    40000,
  )
  swinging = false
  await swingLoop.catch(() => undefined)
  log('melee damage', hurtEnemy)

  if (hurtEnemy.health >= boot.health) {
    console.warn('warn: o‘yinchi zarar olmadi (dushman hujumi tekshirilmadi)')
  }

  // --- Bow ---
  await page.keyboard.press('Digit4')
  await until('yoy tanlanmadi', (s) => s.weapon === 'bow', 8000)
  await page.mouse.down({ button: 'left' })
  await wait(90)
  await page.mouse.up({ button: 'left' })
  const shot = await until('o‘q otilmadi', (s) => s.arrows > 0, 20000)
  log('bow', shot)

  // --- Inventory toggle ---
  await page.keyboard.press('KeyI')
  await page.waitForSelector('.inventory', { timeout: 8000 })
  await page.keyboard.press('KeyI')
  await page.waitForFunction(() => !document.querySelector('.inventory'), { timeout: 8000 })
}

function wait(ms) {
  return new Promise((r) => setTimeout(r, ms))
}
function log(label, data) {
  console.log(label, JSON.stringify(data))
}

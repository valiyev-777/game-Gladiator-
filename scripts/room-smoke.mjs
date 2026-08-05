import { io } from 'socket.io-client'

const URL = process.env.SOCKET_URL || 'http://127.0.0.1:3001'
const log = (...a) => console.log('[smoke]', ...a)

function client(name) {
  const s = io(URL, { transports: ['websocket'], path: '/socket.io' })
  s.on('connect', () => log(name, 'connected', s.id))
  s.on('connect_error', (e) => log(name, 'connect_error', e.message))
  return s
}

const a = client('A')
const b = client('B')

let code = null
let starts = 0
let rematchStarts = 0

a.on('room:waiting', (p) => {
  log('A waiting, code =', p.code, 'index', p.playerIndex)
  code = p.code
  b.emit('room:join', { code })
})

const onStart = (who) => (p) => {
  log(who, 'start', p.code, 'index', p.playerIndex, p.rematch ? '(rematch)' : '')
  if (p.rematch) rematchStarts++
  else starts++

  if (starts === 2) {
    setTimeout(() => {
      log('A dies -> B wins')
      a.emit('match:end', { winnerId: 'opponent' })
    }, 150)
  }
  if (rematchStarts === 2) {
    log('REMATCH OK')
    setTimeout(() => {
      a.close()
      b.close()
      process.exit(0)
    }, 100)
  }
}

a.on('room:start', onStart('A'))
b.on('room:start', onStart('B'))

a.on('room:error', (p) => log('A error', p.message))
b.on('room:error', (p) => log('B error', p.message))

let ended = 0
const onEnded = (who) => (p) => {
  ended++
  log(who, 'match ended, winner =', p.winnerId, '| B id =', b.id)
  if (ended === 2) {
    a.emit('match:rematch')
    b.emit('match:rematch')
  }
}
a.on('match:ended', onEnded('A'))
b.on('match:ended', onEnded('B'))

a.on('connect', () => a.emit('room:create'))

setTimeout(() => {
  log('TIMEOUT — oqim tugamadi')
  process.exit(1)
}, 8000)

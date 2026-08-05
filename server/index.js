import express from 'express'
import { createServer } from 'http'
import { Server } from 'socket.io'
import cors from 'cors'

const PORT = Number(process.env.PORT || 3001)

const app = express()
app.use(cors())
app.get('/health', (_req, res) => res.json({ ok: true }))

const httpServer = createServer(app)
const io = new Server(httpServer, {
  cors: { origin: '*', methods: ['GET', 'POST'] },
})

/** @typedef {{ code: string, players: string[], rematch: Set<string>, phase: 'waiting'|'playing'|'ended', winnerId: string|null }} Room */

/** @type {Map<string, Room>} */
const rooms = new Map()

function makeCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let code = ''
  for (let i = 0; i < 4; i++) {
    code += alphabet[Math.floor(Math.random() * alphabet.length)]
  }
  return rooms.has(code) ? makeCode() : code
}

/**
 * @param {Room} room
 */
function roomPublic(room) {
  return {
    code: room.code,
    players: room.players.length,
    phase: room.phase,
    winnerId: room.winnerId,
  }
}

io.on('connection', (socket) => {
  /** @type {string|null} */
  let currentRoom = null

  socket.emit('server:hello', { id: socket.id })

  socket.on('room:create', () => {
    leaveCurrent()
    const code = makeCode()
    /** @type {Room} */
    const room = {
      code,
      players: [socket.id],
      rematch: new Set(),
      phase: 'waiting',
      winnerId: null,
    }
    rooms.set(code, room)
    currentRoom = code
    socket.join(code)
    socket.emit('room:waiting', { code, playerIndex: 0 })
  })

  socket.on('room:join', (payload) => {
    const code = String(payload?.code || '')
      .trim()
      .toUpperCase()
    const room = rooms.get(code)
    if (!room) {
      socket.emit('room:error', { message: 'Xona topilmadi' })
      return
    }
    if (room.players.length >= 2) {
      socket.emit('room:error', { message: 'Xona to‘la' })
      return
    }
    leaveCurrent()
    room.players.push(socket.id)
    room.phase = 'playing'
    room.winnerId = null
    room.rematch.clear()
    currentRoom = code
    socket.join(code)

    room.players.forEach((id, index) => {
      io.to(id).emit('room:start', {
        code,
        playerIndex: index,
        opponentId: room.players[1 - index],
      })
    })
  })

  socket.on('player:state', (snap) => {
    if (!currentRoom) return
    socket.to(currentRoom).emit('player:state', snap)
  })

  socket.on('player:hit', (payload) => {
    if (!currentRoom) return
    socket.to(currentRoom).emit('player:hit', payload)
  })

  socket.on('match:end', (payload) => {
    const room = currentRoom ? rooms.get(currentRoom) : null
    if (!room || room.phase === 'ended') return
    room.phase = 'ended'
    let winnerId = payload?.winnerId ?? null
    if (winnerId === 'me') winnerId = socket.id
    if (winnerId === 'opponent') {
      winnerId = room.players.find((id) => id !== socket.id) ?? null
    }
    room.winnerId = winnerId
    room.rematch.clear()
    io.to(room.code).emit('match:ended', {
      winnerId: room.winnerId,
    })
  })

  socket.on('match:rematch', () => {
    const room = currentRoom ? rooms.get(currentRoom) : null
    if (!room || room.phase !== 'ended') return
    room.rematch.add(socket.id)
    io.to(room.code).emit('match:rematchVotes', {
      votes: [...room.rematch],
      needed: 2,
    })
    if (room.rematch.size >= 2 && room.players.length === 2) {
      room.phase = 'playing'
      room.winnerId = null
      room.rematch.clear()
      room.players.forEach((id, index) => {
        io.to(id).emit('room:start', {
          code: room.code,
          playerIndex: index,
          opponentId: room.players[1 - index],
          rematch: true,
        })
      })
    }
  })

  socket.on('room:leave', () => leaveCurrent())

  socket.on('disconnect', () => leaveCurrent())

  function leaveCurrent() {
    if (!currentRoom) return
    const room = rooms.get(currentRoom)
    const code = currentRoom
    currentRoom = null
    if (!room) return

    room.players = room.players.filter((id) => id !== socket.id)
    room.rematch.delete(socket.id)
    socket.leave(code)

    if (room.players.length === 0) {
      rooms.delete(code)
      return
    }

    room.phase = 'waiting'
    room.winnerId = null
    room.rematch.clear()
    io.to(code).emit('room:peerLeft', roomPublic(room))
    room.players.forEach((id, index) => {
      io.to(id).emit('room:waiting', { code, playerIndex: index })
    })
  }
})

httpServer.listen(PORT, () => {
  console.log(`gameG multiplayer server on :${PORT}`)
})

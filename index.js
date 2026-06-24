import express from 'express'
import http from 'http'
import { Server } from 'socket.io'
import cors from 'cors'

const app = express()
app.use(cors())
const server = http.createServer(app)

const io = new Server(server, {
  cors: { origin: "*" }
})

const roomUserMap = new Map()

io.on('connection', (socket) => {
  console.log('客户端连接：', socket.id)

  socket.on('join_room', ({ roomId, name }) => {
    socket.join(roomId)
    if (!roomUserMap.has(roomId)) roomUserMap.set(roomId, [])
    const list = roomUserMap.get(roomId)
    list.push({ id: socket.id, name })
    roomUserMap.set(roomId, list)
    socket.to(roomId).emit('user_join', { id: socket.id, name })
  })

  socket.on('leave_room', (roomId) => {
    socket.leave(roomId)
    if (!roomUserMap.has(roomId)) return
    const list = roomUserMap.get(roomId).filter(item => item.id !== socket.id)
    roomUserMap.set(roomId, list)
    socket.to(roomId).emit('user_leave', socket.id)
  })

  socket.on('disconnect', () => {
    roomUserMap.forEach((users, room) => {
      const newList = users.filter(u => u.id !== socket.id)
      roomUserMap.set(room, newList)
      socket.to(room).emit('user_leave', socket.id)
    })
  })
})

const PORT = 8080
server.listen(PORT, () => {
  console.log(`会议信令后端启动成功，端口：${PORT}`)
})
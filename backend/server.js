const express = require("express")
const http = require("http")
const cors = require("cors")
const { Server } = require("socket.io")
const Y = require("yjs")

const app = express()
app.use(cors())

const server = http.createServer(app)
const io = new Server(server, {
  cors: { origin: "*" }
})

/**
 * rooms = {
 *   roomId: Y.Doc
 * }
 */
const rooms = new Map()

io.on("connection", socket => {
  console.log("🔌 Connected:", socket.id)

  socket.on("join-room", roomId => {
    socket.join(roomId)

    // Create doc if room doesn't exist
    if (!rooms.has(roomId)) {
      rooms.set(roomId, new Y.Doc())
    }

    const ydoc = rooms.get(roomId)

    // ✅ SEND FULL DOCUMENT STATE
    const state = Y.encodeStateAsUpdate(ydoc)
    socket.emit("yjs-sync", Array.from(state))
  })

  socket.on("yjs-update", ({ roomId, update }) => {
    const ydoc = rooms.get(roomId)
    if (!ydoc) return

    const binaryUpdate = new Uint8Array(update)

    // ✅ APPLY UPDATE TO SERVER DOC
    Y.applyUpdate(ydoc, binaryUpdate)

    // Broadcast to others
    socket.to(roomId).emit("yjs-update", update)
  })

  socket.on("disconnect", () => {
    console.log("❌ Disconnected:", socket.id)
  })
})

server.listen(3000, () => {
  console.log("🚀 Server running on port 3000")
})

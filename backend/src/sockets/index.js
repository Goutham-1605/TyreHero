const { Server } = require("socket.io");

let io;

const initSocket = (httpServer) => {
  io = new Server(httpServer, {
    cors: {
      origin: process.env.FRONTEND_URL || "http://localhost:3000",
      methods: ["GET", "POST"]
    }
  });

  io.on("connection", (socket) => {
    console.log(`✅ Client connected: ${socket.id}`);
    socket.on("join_shop_room", (shopId) => {
  socket.join(`shop:${shopId}`);
  console.log(`Mechanic ${socket.id} joined shop room: shop:${shopId}`);
});

    socket.on("join_sos_room", (sosId) => {
      socket.join(`sos:${sosId}`);
      console.log(`Client ${socket.id} joined room sos:${sosId}`);
    });

  
    socket.on("mechanic_location", ({ sosId, lat, lng }) => {
  
      socket.to(`sos:${sosId}`).emit("location_update", { lat, lng });
      console.log(`Location update for sos:${sosId} → lat:${lat} lng:${lng}`);
    });

    
    socket.on("leave_sos_room", (sosId) => {
      socket.leave(`sos:${sosId}`);
      console.log(`Client ${socket.id} left room sos:${sosId}`);
    });

    socket.on("disconnect", () => {
      console.log(`Client disconnected: ${socket.id}`);
    });
  });

  return io;
};

const getIO = () => {
  if (!io) {
    throw new Error("Socket.io not initialized!");
  }
  return io;
};

module.exports = { initSocket, getIO };
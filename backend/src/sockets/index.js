const { Server } = require("socket.io");
const devpulse = require("../utils/devpulse");

let io;

// Tracks the last time we received a location update for each active SOS
// session, so we can detect abnormal gaps between updates (not a fixed
// timer — this reflects how mechanic_location actually fires, event-driven).
const lastLocationUpdate = new Map();
const GAP_THRESHOLD_MS = 10000; // flag gaps over 10s as a delay worth investigating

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
      const now = Date.now();
      const lastUpdate = lastLocationUpdate.get(sosId);
      lastLocationUpdate.set(sosId, now);

      if (lastUpdate) {
        const gapMs = now - lastUpdate;
        if (gapMs > GAP_THRESHOLD_MS) {
          devpulse.emit({
            service: "telemetry",
            eventType: "gps_broadcast_delay",
            severity: "warning",
            message: `GPS update gap of ${(gapMs / 1000).toFixed(1)}s during active tracking`,
            metadata: { sosId, gapMs },
          });
        }
      }

      socket.to(`sos:${sosId}`).emit("location_update", { lat, lng });
      console.log(`Location update for sos:${sosId} → lat:${lat} lng:${lng}`);
    });

    
    socket.on("leave_sos_room", (sosId) => {
      socket.leave(`sos:${sosId}`);
      lastLocationUpdate.delete(sosId); // tracking session ended, stop watching its gaps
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
require("dotenv").config()
const express = require("express")
const http = require("http")
const cors = require("cors")
const morgan = require("morgan")
const helmet = require("helmet")
const billingRoutes = require("./routes/billingRoutes");
const authRoutes = require("./routes/authRoutes");
const shopRoutes = require("./routes/shopRoutes");
const sosRoutes = require("./routes/sosRoutes");
const { initSocket } = require("./sockets/index");
const e = require("express")
const connectDB = require("./config/db")

const app = express()
const httpServer = http.createServer(app)

app.use(cors({origin: process.env.FRONTEND_URL || "http://localhost:3000" , credentials : true}))
app.use(helmet())
app.use(morgan("dev"))
app.use(express.json())
connectDB()
app.use('/api/auth', authRoutes);
app.use('/api/shops', shopRoutes);
app.use('/api/sos', sosRoutes);
app.use("/api/billing", billingRoutes);
app.get("/health", (req, res)=> {
    res.send({status:"ok", message:"TyreHero backend is running"})
});
const PORT = process.env.PORT || 5000;
httpServer.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  initSocket(httpServer);
  console.log("Socket.io initialized");
});
module.exports = { app, httpServer };
const http = require("http");
const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const { Server } = require("socket.io");

const connectDB = require("./config/db");
const newsRoutes = require("./routes/newsRoutes");
const fnoRoutes = require("./routes/fnoRoutes");
const sectorRoutes = require("./routes/sectorRoutes");
const dhanAuthRoutes = require("./routes/dhanAuthRoutes");
const errorHandler = require("./middleware/errorHandler");
const { initDhanAuth } = require("./services/dhanAuth");
const { connectDhanRanker } = require("./services/dhanLiveRanker");

dotenv.config();
connectDB();

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
  },
});

const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.json({ message: "Trading Insight Backend is running" });
});

app.use("/api/news", newsRoutes);
app.use("/api/fno", fnoRoutes);
app.use("/api/sectors", sectorRoutes);
app.use("/api/dhan", dhanAuthRoutes);

app.use(errorHandler);

server.listen(PORT, async () => {
  console.log(`Server running on port ${PORT}`);
  await initDhanAuth();
  connectDhanRanker(io);
});

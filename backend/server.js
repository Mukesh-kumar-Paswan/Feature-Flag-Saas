require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const mongoose = require('mongoose');
const redisClient = require('./src/services/redisService');
const { startAnalyticsWorker } = require('./src/services/analyticsWorker');

const adminRoutes = require('./src/routes/adminRoutes');
const clientRoutes = require('./src/routes/clientRoutes');

const app = express();
const httpServer = http.createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: 'http://localhost:5173',
    credentials : true,
  }
});

app.set('io', io);

// Socket.io connection and rooms logic
io.on('connection', (socket) => {
  console.log(`Socket client connected: ${socket.id}`);
  
  socket.on('join_project', (projectId) => {
    console.log(`Socket ${socket.id} joining project room: ${projectId}`);
    socket.join(projectId);
    console.log(`Socket ${socket.id} successfully joined project room: ${projectId}`);
  });
});

const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Mount Routes
app.use('/api/v1/admin', adminRoutes);
app.use('/api/v1/client', clientRoutes);

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log('Connected to MongoDB successfully'))
  .catch((err) => console.error('MongoDB connection error:', err));

// Health Check Endpoint
app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'ok', message: 'Feature Flag SaaS API is running' });
});

// Start Server
const startServer = async () => {
  try {
    await redisClient.connect();
    startAnalyticsWorker();
    httpServer.listen(PORT, () => {
      console.log(`Server is listening on port ${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();

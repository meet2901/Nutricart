import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import productRoutes from './routes/productRoutes.js';
import pantryRoutes from './routes/pantryRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import aiRoutes from './routes/aiRoutes.js';
import { startPantryCron } from './jobs/pantryCron.js';
import { notFound, errorHandler } from './middleware/errorMiddleware.js';

const app = express();
app.set('trust proxy', 1);
const PORT = Number(process.env.PORT) || 5000;

const allowedOrigins = [
  'http://localhost:5173',
  ...(process.env.CLIENT_URL
    ? process.env.CLIENT_URL.split(',')
        .map((url) => url.trim().replace(/\/$/, ''))
        .filter(Boolean)
    : []),
];

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin.replace(/\/$/, ''))) {
        callback(null, true);
      } else {
        const err = new Error(`CORS blocked origin: ${origin}`);
        err.statusCode = 403;
        callback(err);
      }
    },
    credentials: true,
  })
);
app.use(express.json());
app.use(cookieParser());

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    mode: 'mongodb',
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/pantry', pantryRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/ai', aiRoutes);

app.use(notFound);
app.use(errorHandler);

startPantryCron();

async function startServer() {
  await connectDB();
  app.listen(PORT, () => {
    console.log(`NutriCart AI server listening on http://localhost:${PORT}`);
  });
}

startServer();

export default app;

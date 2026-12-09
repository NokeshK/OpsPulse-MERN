import { Router } from 'express';
import mongoose from 'mongoose';

const router = Router();

router.get('/', (_req, res) => {
  const readyStates = ['disconnected', 'connected', 'connecting', 'disconnecting'];
  const dbState = readyStates[mongoose.connection.readyState] || 'unknown';

  res.status(200).json({
    success: true,
    data: {
      status: 'ok',
      database: dbState,
      uptimeSec: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    },
  });
});

export default router;

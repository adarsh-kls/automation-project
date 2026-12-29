import mongoose from 'mongoose';

const DB_STATES = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

/**
 * GET /api/health
 * Reports API uptime and current MongoDB connection state.
 */
export const getHealthStatus = (req, res) => {
  const readyState = mongoose.connection.readyState;

  res.status(200).json({
    status: 'ok',
    service: 'Placement Compass API',
    database: DB_STATES[readyState] || 'unknown',
    timestamp: new Date().toISOString(),
  });
};

const morgan = require('morgan');
const logger = require('../config/logger');

// Custom token for simulation latency
morgan.token('sim-latency', (req) => req.simulationLatency || '-');

const stream = {
  write: (message) => logger.info(message.trim()),
};

const skip = () => process.env.NODE_ENV === 'test';

const morganMiddleware = morgan(
  ':method :url :status :res[content-length] - :response-time ms sim-latency::sim-latency',
  { stream, skip }
);

module.exports = morganMiddleware;
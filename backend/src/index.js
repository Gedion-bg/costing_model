require('dotenv').config();
const app = require('./app');
const logger = require('./config/logger');
const db = require('./config/database');
const cron = require('node-cron');
const spcService = require('./services/spcService');

const PORT = process.env.PORT || 3001;

db.getConnection()
  .then((conn) => {
    logger.info('MySQL database connected successfully');
    conn.release();

    const server = app.listen(PORT, () => {
      logger.info(`South Spring API running on port ${PORT} in ${process.env.NODE_ENV} mode`);
    });

    // Graceful shutdown
    const shutdown = async (signal) => {
      logger.info(`${signal} received: closing HTTP server`);
      server.close(async () => {
        logger.info('HTTP server closed');
        await db.end();
        logger.info('Database pool closed');
        process.exit(0);
      });
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
  })
  .catch((err) => {
    logger.error('Database connection failed:', err);
    process.exit(1);
  });

  // Run on the 2nd of every month at 3 AM (after monthly close)
cron.schedule('0 3 2 * *', async () => {
  logger.info('Starting SPC monthly refresh...');
  try {
    await spcService.refreshAllControlLimits();
    const lastMonth = new Date();
    lastMonth.setMonth(lastMonth.getMonth() - 1);
    const period = lastMonth.toISOString().slice(0, 7) + '-01';
    await spcService.scanRecentAnomalies(period);
    logger.info('SPC monthly refresh completed.');
  } catch (err) {
    logger.error('SPC monthly refresh failed:', err);
  }
});
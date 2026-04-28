// backend/src/app.js
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const cookieParser = require('cookie-parser');
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const morganMiddleware = require('./middleware/morgan');
const errorHandler = require('./middleware/errorHandler');
const logger = require('./config/logger');

const app = express();

// ---------------------------------------------------------------------------
// 1. SECURITY & PERFORMANCE MIDDLEWARE
// ---------------------------------------------------------------------------
app.use(helmet());
app.use(compression());

// ---------------------------------------------------------------------------
// 2. CORS – ALLOW SPECIFIC ORIGINS
// ---------------------------------------------------------------------------
const allowedOrigins = [
  'http://localhost:5173',   // Vite dev server
  'http://localhost:4173',   // Vite preview server
  'https://southspring.local',
];

app.use(cors({
  origin: function (origin, callback) {
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      logger.warn(`CORS blocked origin: ${origin}`);
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
}));

// ---------------------------------------------------------------------------
// 3. BODY PARSING & COOKIES
// ---------------------------------------------------------------------------
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());

// ---------------------------------------------------------------------------
// 4. HTTP REQUEST LOGGING (MORGAN → WINSTON)
// ---------------------------------------------------------------------------
app.use(morganMiddleware);

// ---------------------------------------------------------------------------
// 5. PUBLIC HEALTH CHECK (MONITORING & ALERTING)
// ---------------------------------------------------------------------------
app.get('/api/health', async (req, res) => {
  try {
    const db = require('./config/database');
    await db.query('SELECT 1');

    // Disk usage (Linux/macOS)
    let disk = { used: 'N/A', available: 'N/A', percent: 'N/A' };
    try {
      const df = execSync('df -h /').toString().split('\n')[1].split(/\s+/);
      disk = { used: df[2], available: df[3], percent: df[4] };
    } catch (e) {
      logger.warn('Could not read disk usage');
    }

    // Last backup time – scans the backups directory for the most recent .sql.gz file
    let lastBackup = 'N/A';
    const backupDir = path.join(__dirname, '../backups');
    if (fs.existsSync(backupDir)) {
      const files = fs.readdirSync(backupDir).filter(f => f.endsWith('.sql.gz'));
      if (files.length > 0) {
        const latest = files.sort().pop();
        const stats = fs.statSync(path.join(backupDir, latest));
        lastBackup = stats.mtime.toLocaleString('en-ET');
      }
    }

    res.json({
      status: 'healthy',
      database: 'connected',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      disk: disk,
      lastBackup: lastBackup,
    });
  } catch (err) {
    logger.error('Health check failed:', err);
    res.status(503).json({
      status: 'unhealthy',
      database: 'disconnected',
      error: err.message,
    });
  }
});

// ---------------------------------------------------------------------------
// 6. DUPLICATE HEALTH ENDPOINT UNDER /api/v1 (FOR FRONT‑END apiClient)
// ---------------------------------------------------------------------------
app.get('/api/v1/health', async (req, res) => {
  try {
    const db = require('./config/database');
    await db.query('SELECT 1');

    // Disk usage
    let disk = { used: 'N/A', available: 'N/A', percent: 'N/A' };
    try {
      const df = execSync('df -h /').toString().split('\n')[1].split(/\s+/);
      disk = { used: df[2], available: df[3], percent: df[4] };
    } catch (e) {
      logger.warn('Could not read disk usage');
    }

    // Last backup time
    let lastBackup = 'N/A';
    const backupDir = path.join(__dirname, '../backups');
    if (fs.existsSync(backupDir)) {
      const files = fs.readdirSync(backupDir).filter(f => f.endsWith('.sql.gz'));
      if (files.length > 0) {
        const latest = files.sort().pop();
        const stats = fs.statSync(path.join(backupDir, latest));
        lastBackup = stats.mtime.toLocaleString('en-ET');
      }
    }

    res.json({
      status: 'healthy',
      database: 'connected',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      disk: disk,
      lastBackup: lastBackup,
    });
  } catch (err) {
    logger.error('Health check (v1) failed:', err);
    res.status(503).json({
      status: 'unhealthy',
      database: 'disconnected',
      error: err.message,
    });
  }
});

// ---------------------------------------------------------------------------
// 7. MOUNT API ROUTES
// ---------------------------------------------------------------------------
app.use('/api/v1/auth', require('./routes/auth'));
app.use('/api/v1/skus', require('./routes/skus'));
app.use('/api/v1/skus/admin', require('./routes/skuAdmin'));
app.use('/api/v1/simulate', require('./routes/simulation'));
app.use('/api/v1/reconciliation', require('./routes/reconciliation'));
app.use('/api/v1/production', require('./routes/production'));
app.use('/api/v1/or', require('./routes/or'));
app.use('/api/v1/ai', require('./routes/ai'));
app.use('/api/v1', require('./routes/glance'));
app.use('/api/v1/materials', require('./routes/materials'));
app.use('/api/v1/ledger-mappings', require('./routes/ledgerMappings'));
app.use('/api/v1', require('./routes/bom'));
app.use('/api/v1/audit-pack', require('./routes/auditPack'));
app.use('/api/v1/budget', require('./routes/budget'));
app.use('/api/v1/alerts', require('./routes/alerts'));
app.use('/api/v1/coa', require('./routes/coa'));

// ---------------------------------------------------------------------------
// 8. 404 HANDLER
// ---------------------------------------------------------------------------
app.use((req, res) => {
  res.status(404).json({ error: 'Endpoint not found' });
});

// ---------------------------------------------------------------------------
// 9. GLOBAL ERROR HANDLER (MUST BE LAST)
// ---------------------------------------------------------------------------
app.use(errorHandler);

module.exports = app;
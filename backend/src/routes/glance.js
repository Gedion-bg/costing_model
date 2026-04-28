const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/auth');
const glanceController = require('../controllers/glanceController');

// Note: This endpoint must be authenticated because the service worker sends credentials.
router.get('/glance-data', verifyToken, glanceController.getGlanceData);

module.exports = router;
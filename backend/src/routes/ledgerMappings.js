const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/auth');
const ledgerMappingsController = require('../controllers/ledgerMappingsController');

// Read‑only – any authenticated user can view mappings
router.get('/', verifyToken, ledgerMappingsController.getAll);

module.exports = router;
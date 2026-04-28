const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/auth');
const alertController = require('../controllers/alertController');

router.get('/pet-index', verifyToken, alertController.getPetIndexChange);

module.exports = router;
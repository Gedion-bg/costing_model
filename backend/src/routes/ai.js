const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/auth');
const aiController = require('../controllers/aiController');

router.use(verifyToken);
router.get('/summary', aiController.getSummary);

module.exports = router;
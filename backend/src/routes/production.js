const express = require('express');
const router = express.Router();
const { verifyToken, authorize } = require('../middleware/auth');
const productionController = require('../controllers/productionController');

router.use(verifyToken);
router.post('/logs', authorize('PLANT', 'EXECUTIVE'), productionController.createLog);

module.exports = router;
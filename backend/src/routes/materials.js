const express = require('express');
const router = express.Router();
const { verifyToken, authorize } = require('../middleware/auth');
const materialsController = require('../controllers/materialsController');

router.use(verifyToken);

// All routes require FINANCE or EXECUTIVE role for write, read for others
router.get('/', materialsController.getAll);
router.get('/:id', materialsController.getById);
router.post('/', authorize('FINANCE', 'EXECUTIVE'), materialsController.create);
router.put('/:id', authorize('FINANCE', 'EXECUTIVE'), materialsController.update);
router.delete('/:id', authorize('FINANCE', 'EXECUTIVE'), materialsController.delete);

module.exports = router;
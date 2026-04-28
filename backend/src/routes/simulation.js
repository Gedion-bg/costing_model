const express = require('express');
const router = express.Router();
const { verifyToken, authorize } = require('../middleware/auth');
const simulationController = require('../controllers/simulationController');

// All simulation routes require authentication
router.use(verifyToken);

// Simulation endpoints accessible to EXECUTIVE and FINANCE
router.post('/shock', authorize('EXECUTIVE', 'FINANCE'), simulationController.shock);
router.post('/floor', authorize('EXECUTIVE', 'FINANCE'), simulationController.floorPrice);
router.post('/target', authorize('EXECUTIVE', 'FINANCE'), simulationController.targetPrice);
router.get('/scenarios', authorize('EXECUTIVE', 'FINANCE'), simulationController.getScenarios);

// Commit endpoint restricted to EXECUTIVE only
router.post('/commit', authorize('EXECUTIVE'), simulationController.commit);

module.exports = router;
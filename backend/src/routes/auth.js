const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const userController = require('../controllers/userController');
const { verifyToken, authorize } = require('../middleware/auth');
const rateLimiter = require('../middleware/rateLimiter');

// Apply rate limiting to login
router.post('/login', rateLimiter, authController.login);

// Protected routes
router.post('/logout', verifyToken, authController.logout);
router.post('/refresh', authController.refresh);

// Change password – any authenticated user
router.put('/change-password', verifyToken, authController.changePassword);

// User management – Executive, Finance only
router.get('/users', verifyToken, authorize('EXECUTIVE', 'FINANCE'), userController.getAllUsers);
router.post('/users', verifyToken, authorize('EXECUTIVE', 'FINANCE'), userController.createUser);
router.put('/users/:id', verifyToken, authorize('EXECUTIVE', 'FINANCE'), userController.updateUser);

module.exports = router;
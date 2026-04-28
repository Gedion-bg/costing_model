const bcrypt = require('bcrypt');
const db = require('../config/database');
const logger = require('../config/logger');
const authService = require('../services/authService');
const { SovereignError } = require('../middleware/errorHandler');

const authController = {
  /**
   * POST /api/v1/auth/login
   */
  async login(req, res, next) {
    try {
      const { username, password } = req.body;
      if (!username || !password) {
        throw new SovereignError('Username and password are required', 400);
      }

      const result = await authService.login(username, password, req.ip);

      res.cookie('refreshToken', result.refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 7 * 24 * 60 * 60 * 1000,
        path: '/api/v1/auth/refresh',
      });

      res.json({
        accessToken: result.accessToken,
        user: result.user,
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * POST /api/v1/auth/logout
   */
  async logout(req, res, next) {
    try {
      const accessToken = req.accessToken;
      const refreshToken = req.cookies?.refreshToken;
      const userId = req.user?.id;

      await authService.logout(accessToken, refreshToken, userId);

      res.clearCookie('refreshToken', { path: '/api/v1/auth/refresh' });
      res.setHeader('Clear-Site-Data', '"cache", "cookies", "storage"');

      res.json({ message: 'Logged out successfully' });
    } catch (err) {
      next(err);
    }
  },

  /**
   * POST /api/v1/auth/refresh
   */
  async refresh(req, res, next) {
    try {
      const refreshToken = req.cookies?.refreshToken;
      if (!refreshToken) {
        throw new SovereignError('No refresh token provided', 401);
      }

      const result = await authService.refresh(refreshToken);

      res.json({
        accessToken: result.accessToken,
      });
    } catch (err) {
      res.clearCookie('refreshToken', { path: '/api/v1/auth/refresh' });
      next(err);
    }
  },

  /**
   * PUT /api/v1/auth/change-password
   * Body: { currentPassword, newPassword }
   */
  async changePassword(req, res, next) {
    try {
      const { currentPassword, newPassword } = req.body;
      if (!currentPassword || !newPassword) {
        throw new SovereignError('Current and new passwords are required', 400);
      }
      if (newPassword.length < 6) {
        throw new SovereignError('New password must be at least 6 characters', 400);
      }

      // Verify current password
      const [rows] = await db.query(
        'SELECT password_hash FROM sys_users WHERE id = $1',
        [req.user.id]
      );
      const isValid = await bcrypt.compare(currentPassword, rows[0].password_hash);
      if (!isValid) {
        throw new SovereignError('Current password is incorrect', 400);
      }

      // Hash and save new password
      const saltRounds = 12;
      const newHash = await bcrypt.hash(newPassword, saltRounds);
      await db.query('UPDATE sys_users SET password_hash = $1 WHERE id = $2', [newHash, req.user.id]);

      logger.audit('PASSWORD_CHANGED', req.user.id, {});

      res.json({ success: true, message: 'Password changed successfully.' });
    } catch (err) {
      next(err);
    }
  },
};

module.exports = authController;
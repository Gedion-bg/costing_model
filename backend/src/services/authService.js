const bcrypt = require('bcrypt');
const db = require('../config/database');
const logger = require('../config/logger');
const { signToken, signRefreshToken, verifyToken } = require('../utils/jwt');
const { SovereignError } = require('../middleware/errorHandler');

// In‑memory token blacklist (for logout)
const tokenBlacklist = new Set();

// Clean up blacklist periodically (remove expired tokens)
setInterval(() => {
  for (const token of tokenBlacklist) {
    try {
      verifyToken(token);
    } catch (err) {
      // Token is expired, remove from blacklist
      tokenBlacklist.delete(token);
    }
  }
}, 60 * 1000); // Every minute

const authService = {
  /**
   * Authenticate user credentials
   */
  async login(username, password, ipAddress) {
    const [rows] = await db.query(
      `SELECT id, username, password_hash, full_name, role, is_active 
       FROM sys_users WHERE username = $1`,
      [username]
    );

    if (rows.length === 0) {
      logger.warn(`Failed login attempt: user '${username}' not found`, { ip: ipAddress });
      throw new SovereignError('Invalid credentials', 401);
    }

    const user = rows[0];

    if (!user.is_active) {
      logger.warn(`Failed login attempt: user '${username}' is inactive`, { ip: ipAddress });
      throw new SovereignError('Account is inactive', 401);
    }

    const isValid = await bcrypt.compare(password, user.password_hash);
    if (!isValid) {
      logger.warn(`Failed login attempt: invalid password for '${username}'`, { ip: ipAddress });
      throw new SovereignError('Invalid credentials', 401);
    }

    // Update last_login
    await db.query('UPDATE sys_users SET last_login = NOW() WHERE id = $1', [user.id]);

    const payload = {
      id: user.id,
      username: user.username,
      role: user.role,
    };

    const accessToken = signToken(payload);
    const refreshToken = signRefreshToken(payload);

    logger.audit('LOGIN_SUCCESS', user.id, { username: user.username, ip: ipAddress });

    return {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        username: user.username,
        full_name: user.full_name,
        role: user.role,
      },
    };
  },

  /**
   * Logout user – add tokens to blacklist
   */
  async logout(accessToken, refreshToken, userId) {
    if (accessToken) {
      tokenBlacklist.add(accessToken);
    }
    if (refreshToken) {
      tokenBlacklist.add(refreshToken);
    }
    logger.audit('LOGOUT', userId, { timestamp: new Date().toISOString() });
    return true;
  },

  /**
   * Refresh access token using refresh token
   */
  async refresh(refreshToken) {
    if (tokenBlacklist.has(refreshToken)) {
      throw new SovereignError('Token revoked', 401);
    }

    try {
      const decoded = verifyToken(refreshToken);

      const [rows] = await db.query(
        'SELECT id, username, role, is_active FROM sys_users WHERE id = $1',
        [decoded.id]
      );

      if (rows.length === 0 || !rows[0].is_active) {
        throw new SovereignError('User not found or inactive', 401);
      }

      const user = rows[0];
      const payload = { id: user.id, username: user.username, role: user.role };
      const newAccessToken = signToken(payload);

      logger.audit('TOKEN_REFRESH', user.id, { timestamp: new Date().toISOString() });

      return { accessToken: newAccessToken };
    } catch (err) {
      throw new SovereignError('Invalid refresh token', 401);
    }
  },

  /**
   * Validate access token (used in middleware)
   */
  validateAccessToken(token) {
    if (tokenBlacklist.has(token)) {
      throw new SovereignError('Token revoked', 401);
    }
    return verifyToken(token);
  },

  /**
   * Check if token is blacklisted
   */
  isTokenBlacklisted(token) {
    return tokenBlacklist.has(token);
  },
};

module.exports = authService;
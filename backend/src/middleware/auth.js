const authService = require('../services/authService');
const { SovereignError } = require('./errorHandler');

/**
 * Verify JWT access token and attach user to request
 */
const verifyToken = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return next(new SovereignError('No token provided', 401));
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = authService.validateAccessToken(token);
    req.user = decoded;
    req.accessToken = token;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return next(new SovereignError('Token expired', 401));
    }
    if (err.name === 'JsonWebTokenError') {
      return next(new SovereignError('Invalid token', 401));
    }
    next(err);
  }
};

/**
 * Role‑based authorization middleware
 * @param {...string} allowedRoles - Roles permitted to access the route
 */
const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(new SovereignError('Authentication required', 401));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(new SovereignError('Insufficient permissions', 403));
    }
    next();
  };
};

module.exports = { verifyToken, authorize };
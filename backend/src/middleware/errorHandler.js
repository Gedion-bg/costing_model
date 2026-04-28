const logger = require('../config/logger');
const crypto = require('crypto');

class SovereignError extends Error {
  constructor(message, statusCode, forensicId = null) {
    super(message);
    this.statusCode = statusCode;
    this.forensicId = forensicId || crypto.randomBytes(6).toString('hex');
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

const errorHandler = (err, req, res, next) => {
  let error = err;

  if (!(error instanceof SovereignError)) {
    const forensicId = crypto.randomBytes(6).toString('hex');
    error = new SovereignError(
      err.message || 'Internal Server Error',
      err.statusCode || 500,
      forensicId
    );
  }

  logger.error({
    message: error.message,
    forensicId: error.forensicId,
    statusCode: error.statusCode,
    stack: error.stack,
    url: req.originalUrl,
    method: req.method,
    ip: req.ip,
    userId: req.user?.id,
  });

  const response = {
    error: error.message,
    forensicId: error.forensicId,
  };

  if (process.env.NODE_ENV === 'development') {
    response.stack = error.stack;
  }

  res.status(error.statusCode).json(response);
};

module.exports = errorHandler;
module.exports.SovereignError = SovereignError;
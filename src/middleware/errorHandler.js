'use strict';

function notFoundHandler(_req, res) {
  res.status(404).json({
    success: false,
    message: 'Route not found',
  });
}

function errorHandler(err, _req, res, _next) {
  const statusCode = err.statusCode && err.statusCode >= 400 && err.statusCode < 500
    ? err.statusCode
    : 500;

  if (statusCode === 500) {
    console.error('Unhandled API error:', err.message);
  }

  res.status(statusCode).json({
    success: false,
    message: statusCode === 500 ? 'Internal server error' : err.message,
  });
}

module.exports = {
  notFoundHandler,
  errorHandler,
};

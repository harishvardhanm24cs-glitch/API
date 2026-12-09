'use strict';

const crypto = require('crypto');

function sha256(value) {
  return crypto.createHash('sha256').update(value, 'utf8').digest();
}

function authenticate(req, res, next) {
  const expectedKey = process.env.API_ACCESS_KEY;
  if (!expectedKey) {
    return res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }

  const authHeader = req.headers.authorization;
  if (typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      message: 'Unauthorized: valid API key required',
    });
  }

  const providedToken = authHeader.slice(7).trim();
  if (!providedToken) {
    return res.status(401).json({
      success: false,
      message: 'Unauthorized: valid API key required',
    });
  }

  const providedHash = sha256(providedToken);
  const expectedHash = sha256(expectedKey);

  if (!crypto.timingSafeEqual(providedHash, expectedHash)) {
    return res.status(401).json({
      success: false,
      message: 'Unauthorized: valid API key required',
    });
  }

  return next();
}

module.exports = authenticate;

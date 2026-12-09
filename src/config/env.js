'use strict';

function parsePositiveInt(value, name) {
  const num = Number(value);
  if (!Number.isInteger(num) || num <= 0) {
    throw new Error(`Invalid configuration: ${name} must be a positive integer.`);
  }
  return num;
}

function validateConfig() {
  const apiKey = process.env.API_ACCESS_KEY;
  if (!apiKey || typeof apiKey !== 'string' || apiKey.trim().length < 32) {
    throw new Error('Invalid configuration: API_ACCESS_KEY must be set and at least 32 characters.');
  }

  const requiredStrings = ['DB_HOST', 'DB_NAME', 'DB_USER'];
  for (const key of requiredStrings) {
    if (!process.env[key] || String(process.env[key]).trim() === '') {
      throw new Error(`Invalid configuration: ${key} is required.`);
    }
  }

  parsePositiveInt(process.env.PORT || 3000, 'PORT');
  parsePositiveInt(process.env.DB_PORT || 3306, 'DB_PORT');
  parsePositiveInt(process.env.RATE_LIMIT_WINDOW_MS || 900000, 'RATE_LIMIT_WINDOW_MS');
  parsePositiveInt(process.env.RATE_LIMIT_MAX || 100, 'RATE_LIMIT_MAX');
}

module.exports = {
  validateConfig,
};

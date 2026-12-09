'use strict';

const express = require('express');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');

const catalogRoutes = require('./routes/catalogRoutes');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

function createApp(options = {}) {
  const app = express();

  app.disable('x-powered-by');
  app.use(helmet());
  app.use(express.json());

  // Safe logging: method, url, status, response-time only (no headers/tokens)
  app.use(morgan(':method :url :status :response-time ms'));

  const windowMs = options.rateLimitWindowMs ?? (Number(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000);
  const max = options.rateLimitMax ?? (Number(process.env.RATE_LIMIT_MAX) || 100);

  app.use(
    rateLimit({
      windowMs,
      max,
      standardHeaders: true,
      legacyHeaders: false,
      handler: (_req, res) => {
        res.status(429).json({
          success: false,
          message: 'Too many requests. Please try again later.',
        });
      },
    })
  );

  app.get('/health', (_req, res) => {
    res.status(200).json({
      success: true,
      message: 'Service is healthy',
    });
  });

  app.use('/api/v1/catalog', catalogRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

const app = createApp();
app.createApp = createApp;

module.exports = app;

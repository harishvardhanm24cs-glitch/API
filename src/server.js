'use strict';

require('dotenv').config();

const app = require('./app');
const { validateConfig } = require('./config/env');
const { testConnection } = require('./config/db');

const PORT = Number(process.env.PORT) || 3000;

async function startServer() {
  validateConfig();
  await testConnection();

  return app.listen(PORT, () => {
    console.log(`IBM Catalogue API listening on port ${PORT}`);
  });
}

if (require.main === module) {
  startServer().catch((err) => {
    console.error('Server startup failed:', err.message);
    process.exit(1);
  });
}

module.exports = {
  app,
  startServer,
};

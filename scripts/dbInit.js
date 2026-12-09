'use strict';

require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const { buildPoolConfig } = require('../src/config/db');

async function initDatabase() {
  const schemaPath = path.resolve(__dirname, '..', 'database', 'schema.sql');
  const schemaSql = fs.readFileSync(schemaPath, 'utf8');

  const statements = schemaSql
    .split(';')
    .map((stmt) => stmt.trim())
    .filter((stmt) => stmt.length > 0);

  const user = process.env.IMPORT_DB_USER || process.env.DB_USER || 'root';
  const password =
    process.env.IMPORT_DB_PASSWORD !== undefined
      ? process.env.IMPORT_DB_PASSWORD
      : process.env.DB_PASSWORD || '';

  const connection = await mysql.createConnection(buildPoolConfig(user, password, false));
  try {
    for (const statement of statements) {
      await connection.query(statement);
    }
    console.log('Database schema initialized successfully.');
  } finally {
    await connection.end();
  }
}

initDatabase().catch((err) => {
  console.error('Database initialization failed:', err.message);
  process.exit(1);
});

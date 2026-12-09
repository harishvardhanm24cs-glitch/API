'use strict';

require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

function loadServerPublicKey() {
  const keyPath = process.env.DB_SERVER_PUBLIC_KEY_PATH;
  if (!keyPath || String(keyPath).trim() === '') {
    return undefined;
  }

  const resolvedPath = path.resolve(String(keyPath).trim());
  if (!fs.existsSync(resolvedPath)) {
    throw new Error('Configured DB_SERVER_PUBLIC_KEY_PATH file does not exist.');
  }

  return fs.readFileSync(resolvedPath, 'utf8');
}

function buildPoolConfig(user, password, includeDatabase = true) {
  const config = {
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT) || 3306,
    user,
    password,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    charset: 'utf8mb4',
  };

  const serverPublicKey = loadServerPublicKey();
  if (serverPublicKey) {
    config.serverPublicKey = serverPublicKey;
  }

  if (includeDatabase) {
    config.database = process.env.DB_NAME || 'ibm_catalogue';
  }

  return config;
}

const pool = mysql.createPool(
  buildPoolConfig(process.env.DB_USER || 'root', process.env.DB_PASSWORD || '')
);

function createImporterPool() {
  return mysql.createPool(
    buildPoolConfig(
      process.env.IMPORT_DB_USER || process.env.DB_USER || 'root',
      process.env.IMPORT_DB_PASSWORD !== undefined
        ? process.env.IMPORT_DB_PASSWORD
        : process.env.DB_PASSWORD || ''
    )
  );
}

async function testConnection(targetPool = pool) {
  const connection = await targetPool.getConnection();
  try {
    await connection.ping();
  } finally {
    connection.release();
  }
}

module.exports = {
  pool,
  createImporterPool,
  buildPoolConfig,
  testConnection,
};

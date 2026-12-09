'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const rootDir = path.resolve(__dirname, '..');
const envPath = path.join(rootDir, '.env');
const envExamplePath = path.join(rootDir, '.env.example');

function ensureEnvFile() {
  if (!fs.existsSync(envPath)) {
    if (fs.existsSync(envExamplePath)) {
      fs.copyFileSync(envExamplePath, envPath);
    } else {
      fs.writeFileSync(envPath, 'API_ACCESS_KEY=\n', 'utf8');
    }
  }
}

function generateApiKey() {
  ensureEnvFile();

  const raw = fs.readFileSync(envPath, 'utf8');
  const lines = raw.split(/\r?\n/);
  const keyLineIndex = lines.findIndex((line) => /^\s*API_ACCESS_KEY\s*=/.test(line));

  if (keyLineIndex !== -1) {
    const existingValue = lines[keyLineIndex].split('=').slice(1).join('=').trim();
    if (existingValue.length >= 32) {
      console.log('API_ACCESS_KEY is already set with a valid value. Skipping generation.');
      return;
    }
  }

  const newKey = crypto.randomBytes(32).toString('hex');
  const updatedLine = `API_ACCESS_KEY=${newKey}`;

  if (keyLineIndex !== -1) {
    lines[keyLineIndex] = updatedLine;
  } else {
    lines.push(updatedLine);
  }

  const output = lines.join('\n').replace(/\n+$/, '\n');
  fs.writeFileSync(envPath, output, 'utf8');
  console.log('API_ACCESS_KEY generated and saved to .env.');
}

generateApiKey();

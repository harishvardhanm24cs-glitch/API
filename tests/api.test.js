'use strict';

require('dotenv').config();
const { describe, it, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');

const app = require('../src/app');
const { pool } = require('../src/config/db');
const { escapeLike, formatCatalogRow } = require('../src/services/catalogService');

const API_KEY = process.env.API_ACCESS_KEY;
const originalQuery = pool.query.bind(pool);

afterEach(() => {
  pool.query = originalQuery;
});

describe('API Security, Validation & Error Handling', () => {
  it('returns 200 on /health without authentication', async () => {
    const res = await request(app).get('/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
  });

  it('rejects missing, incorrect, and malformed Bearer API keys with 401 and no data', async () => {
    const cases = [
      undefined,
      'Bearer',
      'Bearer ',
      'Basic dXNlcjpwYXNz',
      'Bearer wrong-key-value',
      API_KEY,
    ];

    for (const authHeader of cases) {
      const req = request(app).get('/api/v1/catalog');
      if (authHeader !== undefined) {
        req.set('Authorization', authHeader);
      }
      const res = await req;
      assert.equal(res.status, 401);
      assert.equal(res.body.success, false);
      assert.equal(res.body.message, 'Unauthorized: valid API key required');
      assert.equal(res.body.data, undefined);
    }
  });

  it('rejects invalid type, level, Boolean, page, limit, and unsupported params with 400', async () => {
    const invalidQueries = [
      '/api/v1/catalog?type=video',
      '/api/v1/catalog?type=course&type=lab',
      '/api/v1/catalog?level=Invalid',
      '/api/v1/catalog?level=',
      '/api/v1/catalog?level=Beginner&level=Advanced',
      '/api/v1/catalog?premium=yes',
      '/api/v1/catalog?type=lab&premium=true',
      '/api/v1/catalog?featured_for_smash=1',
      '/api/v1/catalog?page=0',
      '/api/v1/catalog?page=-2',
      '/api/v1/catalog?page=1.5',
      '/api/v1/catalog?page=abc',
      '/api/v1/catalog?limit=0',
      '/api/v1/catalog?limit=101',
      '/api/v1/catalog?limit=xyz',
      '/api/v1/catalog?unknownParam=test',
    ];

    for (const url of invalidQueries) {
      const res = await request(app).get(url).set('Authorization', `Bearer ${API_KEY}`);
      assert.equal(res.status, 400, `Expected 400 for ${url}, got ${res.status}`);
      assert.equal(res.body.success, false);
    }
  });

  it('returns 404 for unknown routes and rejects write methods on /api/v1/catalog', async () => {
    const unknownRes = await request(app).get('/api/v1/does-not-exist');
    assert.equal(unknownRes.status, 404);
    assert.equal(unknownRes.body.success, false);

    for (const method of ['post', 'put', 'patch', 'delete']) {
      const res = await request(app)[method]('/api/v1/catalog').set(
        'Authorization',
        `Bearer ${API_KEY}`
      );
      assert.equal(res.status, 404);
      assert.equal(res.body.success, false);
    }
  });

  it('enforces rate limiting and returns 429 when exceeded', async () => {
    const limitedApp = app.createApp({ rateLimitWindowMs: 60000, rateLimitMax: 2 });

    const r1 = await request(limitedApp).get('/health');
    const r2 = await request(limitedApp).get('/health');
    const r3 = await request(limitedApp).get('/health');

    assert.equal(r1.status, 200);
    assert.equal(r2.status, 200);
    assert.equal(r3.status, 429);
    assert.equal(r3.body.success, false);
  });

  it('sanitizes 500 errors without leaking stack traces or credentials', async () => {
    pool.query = async () => {
      throw new Error('ER_ACCESS_DENIED_ERROR: secret_password_leak');
    };

    const res = await request(app)
      .get('/api/v1/catalog')
      .set('Authorization', `Bearer ${API_KEY}`);

    assert.equal(res.status, 500);
    assert.equal(res.body.success, false);
    assert.equal(res.body.message, 'Internal server error');
    assert.equal(JSON.stringify(res.body).includes('secret_password_leak'), false);
    assert.equal(JSON.stringify(res.body).includes('stack'), false);
  });

  it('treats SQL injection payloads as literal parameterized values and escapes LIKE wildcards', async () => {
    const capturedParams = [];
    pool.query = async (_sql, params) => {
      capturedParams.push(params);
      if (capturedParams.length === 1) return [[{ totalRecords: 0 }]];
      return [[]];
    };

    const payload = "' OR '1'='1; -- %_";
    const res = await request(app)
      .get(`/api/v1/catalog?search=${encodeURIComponent(payload)}`)
      .set('Authorization', `Bearer ${API_KEY}`);

    assert.equal(res.status, 200);
    assert.equal(res.body.pagination.totalRecords, 0);
    assert.ok(capturedParams[0].every((p) => typeof p === 'string'));
    assert.equal(escapeLike('100%_test!'), '100!%!_test!!');
  });

  it('formats course and lab rows with exact fields, Boolean conversions, and no internal IDs', () => {
    const course = formatCatalogRow({
      id: 99,
      type: 'course',
      name: 'Intro to AI',
      code: 'ML0104EN',
      effort: '3 hours',
      level: 'Beginner',
      topic: 'AI',
      premium: 1,
      final_exam: 'No',
      comments: null,
      featured_for_smash: 1,
      created_at: '2026-01-01',
    });

    assert.deepEqual(course, {
      type: 'course',
      name: 'Intro to AI',
      code: 'ML0104EN',
      effort: '3 hours',
      level: 'Beginner',
      topic: 'AI',
      premium: true,
      finalExam: 'No',
      comments: null,
      featured_for_smash: true,
    });

    const lab = formatCatalogRow({
      id: 100,
      type: 'lab',
      name: 'Build Chatbot',
      code: 'GP001',
      difficulty: 'Intermediate',
      skills: 'Python',
      featured_for_smash: 0,
    });

    assert.deepEqual(lab, {
      type: 'lab',
      name: 'Build Chatbot',
      code: 'GP001',
      difficulty: 'Intermediate',
      skills: 'Python',
      featured_for_smash: false,
    });
  });
});

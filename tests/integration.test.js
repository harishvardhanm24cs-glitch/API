'use strict';

require('dotenv').config();
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const request = require('supertest');

const app = require('../src/app');
const { pool, testConnection } = require('../src/config/db');

const API_KEY = process.env.API_ACCESS_KEY;

let mysqlAvailable = false;

describe('Live MySQL Integration Tests', () => {
  before(async () => {
    try {
      await testConnection();
      mysqlAvailable = true;
    } catch {
      mysqlAvailable = false;
    }
  });

  after(async () => {
    await pool.end();
  });

  it('fetches all 755 records with default pagination (38 pages, 20 items)', async (t) => {
    if (!mysqlAvailable) return t.skip('MySQL server unavailable');

    const res = await request(app)
      .get('/api/v1/catalog')
      .set('Authorization', `Bearer ${API_KEY}`);

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.message, 'Catalogue data fetched successfully');
    assert.equal(res.body.data.length, 20);
    assert.deepEqual(res.body.pagination, {
      page: 1,
      limit: 20,
      totalRecords: 755,
      totalPages: 38,
    });

    for (const item of res.body.data) {
      assert.equal(item.id, undefined);
      assert.equal(typeof item.featured_for_smash, 'boolean');
    }
  });

  it('returns 309 courses and 446 labs with exact premium counts (194 true, 115 false)', async (t) => {
    if (!mysqlAvailable) return t.skip('MySQL server unavailable');

    const coursesRes = await request(app)
      .get('/api/v1/catalog?type=course')
      .set('Authorization', `Bearer ${API_KEY}`);
    assert.equal(coursesRes.status, 200);
    assert.equal(coursesRes.body.pagination.totalRecords, 309);

    const labsRes = await request(app)
      .get('/api/v1/catalog?type=lab')
      .set('Authorization', `Bearer ${API_KEY}`);
    assert.equal(labsRes.status, 200);
    assert.equal(labsRes.body.pagination.totalRecords, 446);

    const premTrueRes = await request(app)
      .get('/api/v1/catalog?type=course&premium=true')
      .set('Authorization', `Bearer ${API_KEY}`);
    assert.equal(premTrueRes.status, 200);
    assert.equal(premTrueRes.body.pagination.totalRecords, 194);

    const premFalseRes = await request(app)
      .get('/api/v1/catalog?type=course&premium=false')
      .set('Authorization', `Bearer ${API_KEY}`);
    assert.equal(premFalseRes.status, 200);
    assert.equal(premFalseRes.body.pagination.totalRecords, 115);
  });

  it('supports search, level, topic, combined filters, featured_for_smash, and empty results', async (t) => {
    if (!mysqlAvailable) return t.skip('MySQL server unavailable');

    const featuredRes = await request(app)
      .get('/api/v1/catalog?featured_for_smash=true')
      .set('Authorization', `Bearer ${API_KEY}`);
    assert.equal(featuredRes.status, 200);
    assert.equal(featuredRes.body.pagination.totalRecords, 1);
    const mlCourse = featuredRes.body.data.find((d) => d.code === 'ML0104EN');
    assert.ok(mlCourse);
    assert.equal(mlCourse.featured_for_smash, true);
    assert.deepEqual(Object.keys(mlCourse).sort(), [
      'code',
      'comments',
      'effort',
      'featured_for_smash',
      'finalExam',
      'level',
      'name',
      'premium',
      'topic',
      'type',
    ]);

    const notFeaturedRes = await request(app)
      .get('/api/v1/catalog?featured_for_smash=false')
      .set('Authorization', `Bearer ${API_KEY}`);
    assert.equal(notFeaturedRes.status, 200);
    assert.equal(notFeaturedRes.body.pagination.totalRecords, 754);

    const labSampleRes = await request(app)
      .get('/api/v1/catalog?type=lab&search=GPXX022OEN')
      .set('Authorization', `Bearer ${API_KEY}`);
    assert.equal(labSampleRes.status, 200);
    const gpLab = labSampleRes.body.data.find((d) => d.code === 'GPXX022OEN');
    assert.ok(gpLab);
    assert.equal(gpLab.featured_for_smash, false);
    assert.deepEqual(Object.keys(gpLab).sort(), [
      'code',
      'difficulty',
      'featured_for_smash',
      'name',
      'skills',
      'type',
    ]);

    for (const validLevel of ['Beginner', 'Intermediate', 'Advanced', 'Expert']) {
      const levelRes = await request(app)
        .get(`/api/v1/catalog?level=${validLevel}`)
        .set('Authorization', `Bearer ${API_KEY}`);
      assert.equal(levelRes.status, 200);
    }

    const combinedRes = await request(app)
      .get('/api/v1/catalog?type=course&search=python&level=Beginner')
      .set('Authorization', `Bearer ${API_KEY}`);
    assert.equal(combinedRes.status, 200);

    const emptyRes = await request(app)
      .get('/api/v1/catalog?topic=NonExistentTopicXYZ')
      .set('Authorization', `Bearer ${API_KEY}`);
    assert.equal(emptyRes.status, 200);
    assert.equal(emptyRes.body.data.length, 0);
    assert.equal(emptyRes.body.pagination.totalRecords, 0);
    assert.equal(emptyRes.body.pagination.totalPages, 0);
  });

  it('maintains stable pagination and resists SQL injection', async (t) => {
    if (!mysqlAvailable) return t.skip('MySQL server unavailable');

    const page38 = await request(app)
      .get('/api/v1/catalog?page=38&limit=20')
      .set('Authorization', `Bearer ${API_KEY}`);
    assert.equal(page38.status, 200);
    assert.equal(page38.body.data.length, 15);

    const sqliRes = await request(app)
      .get(`/api/v1/catalog?search=${encodeURIComponent("' OR '1'='1")}`)
      .set('Authorization', `Bearer ${API_KEY}`);
    assert.equal(sqliRes.status, 200);
    assert.equal(sqliRes.body.pagination.totalRecords, 0);
  });

  it('preserves all 755 records without duplicates on repeated import', async (t) => {
    if (!mysqlAvailable) return t.skip('MySQL server unavailable');

    execFileSync(process.execPath, ['scripts/importData.js'], { stdio: 'pipe' });
    execFileSync(process.execPath, ['scripts/dbVerify.js'], { stdio: 'pipe' });
  });
});

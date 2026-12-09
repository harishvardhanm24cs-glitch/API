'use strict';

require('dotenv').config();
const { pool } = require('../src/config/db');

async function verifyDatabase() {
  try {
    const [[courseStats]] = await pool.query(`
      SELECT
        COUNT(*) AS total,
        SUM(CASE WHEN premium = 1 THEN 1 ELSE 0 END) AS premiumTrue,
        SUM(CASE WHEN premium = 0 THEN 1 ELSE 0 END) AS premiumFalse,
        SUM(CASE WHEN featured_for_smash = 1 THEN 1 ELSE 0 END) AS featuredTrue
      FROM courses
    `);

    const [[labStats]] = await pool.query(`
      SELECT
        COUNT(*) AS total,
        SUM(CASE WHEN featured_for_smash = 1 THEN 1 ELSE 0 END) AS featuredTrue
      FROM guided_projects
    `);

    const coursesTotal = Number(courseStats.total);
    const labsTotal = Number(labStats.total);
    const combinedTotal = coursesTotal + labsTotal;
    const premiumTrue = Number(courseStats.premiumTrue || 0);
    const premiumFalse = Number(courseStats.premiumFalse || 0);

    console.log(
      JSON.stringify({
        courses: coursesTotal,
        guided_projects: labsTotal,
        total: combinedTotal,
        premium_true: premiumTrue,
        premium_false: premiumFalse,
        featured_courses: Number(courseStats.featuredTrue || 0),
        featured_labs: Number(labStats.featuredTrue || 0),
      })
    );

    if (
      coursesTotal !== 309 ||
      labsTotal !== 446 ||
      combinedTotal !== 755 ||
      premiumTrue !== 194 ||
      premiumFalse !== 115
    ) {
      throw new Error('Database record counts do not match expected totals.');
    }

    console.log('Database verification passed.');
  } finally {
    await pool.end();
  }
}

verifyDatabase().catch((err) => {
  console.error('Database verification failed:', err.message);
  process.exit(1);
});

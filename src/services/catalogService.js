'use strict';

const { pool } = require('../config/db');

function escapeLike(value) {
  return value.replace(/[!%_]/g, '!$&');
}

function buildCourseBranch(filters) {
  const conditions = [];
  const params = [];

  if (filters.search) {
    const pattern = `%${escapeLike(filters.search.toLowerCase())}%`;
    conditions.push(
      "(LOWER(name) LIKE ? ESCAPE '!' OR LOWER(code) LIKE ? ESCAPE '!' OR LOWER(COALESCE(topic, '')) LIKE ? ESCAPE '!')"
    );
    params.push(pattern, pattern, pattern);
  }

  if (filters.level) {
    conditions.push("LOWER(COALESCE(level, '')) = LOWER(?)");
    params.push(filters.level);
  }

  if (filters.topic) {
    const topicPattern = `%${escapeLike(filters.topic.toLowerCase())}%`;
    conditions.push("LOWER(COALESCE(topic, '')) LIKE ? ESCAPE '!'");
    params.push(topicPattern);
  }

  if (filters.premium !== undefined) {
    conditions.push('premium = ?');
    params.push(filters.premium ? 1 : 0);
  }

  if (filters.featured_for_smash !== undefined) {
    conditions.push('featured_for_smash = ?');
    params.push(filters.featured_for_smash ? 1 : 0);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const sql = `
    SELECT
      'course' AS type,
      name,
      code,
      effort,
      level,
      topic,
      premium,
      finalExam AS final_exam,
      comments,
      NULL AS difficulty,
      NULL AS skills,
      featured_for_smash
    FROM courses
    ${whereClause}
  `;

  return { sql, params };
}

function buildLabBranch(filters) {
  const conditions = [];
  const params = [];

  if (filters.search) {
    const pattern = `%${escapeLike(filters.search.toLowerCase())}%`;
    conditions.push(
      "(LOWER(name) LIKE ? ESCAPE '!' OR LOWER(code) LIKE ? ESCAPE '!' OR LOWER(COALESCE(skills, '')) LIKE ? ESCAPE '!' OR LOWER(COALESCE(difficulty, '')) LIKE ? ESCAPE '!')"
    );
    params.push(pattern, pattern, pattern, pattern);
  }

  if (filters.level) {
    conditions.push("LOWER(COALESCE(difficulty, '')) = LOWER(?)");
    params.push(filters.level);
  }

  if (filters.topic) {
    const topicPattern = `%${escapeLike(filters.topic.toLowerCase())}%`;
    conditions.push("LOWER(COALESCE(skills, '')) LIKE ? ESCAPE '!'");
    params.push(topicPattern);
  }

  if (filters.featured_for_smash !== undefined) {
    conditions.push('featured_for_smash = ?');
    params.push(filters.featured_for_smash ? 1 : 0);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const sql = `
    SELECT
      'lab' AS type,
      name,
      code,
      NULL AS effort,
      NULL AS level,
      NULL AS topic,
      NULL AS premium,
      NULL AS final_exam,
      NULL AS comments,
      difficulty,
      skills,
      featured_for_smash
    FROM guided_projects
    ${whereClause}
  `;

  return { sql, params };
}

function formatCatalogRow(row) {
  if (row.type === 'course') {
    return {
      type: 'course',
      name: row.name,
      code: row.code,
      effort: row.effort,
      level: row.level,
      topic: row.topic,
      premium: Boolean(row.premium),
      finalExam: row.final_exam !== undefined ? row.final_exam : row.finalExam,
      comments: row.comments,
      featured_for_smash: Boolean(row.featured_for_smash),
    };
  }

  return {
    type: 'lab',
    name: row.name,
    code: row.code,
    difficulty: row.difficulty,
    skills: row.skills,
    featured_for_smash: Boolean(row.featured_for_smash),
  };
}

async function getCatalog(filters, dbPool = pool) {
  const branches = [];
  const params = [];

  const includeCourses = filters.type === 'all' || filters.type === 'course';
  const includeLabs =
    (filters.type === 'all' || filters.type === 'lab') && filters.premium === undefined;

  if (includeCourses) {
    const courseBranch = buildCourseBranch(filters);
    branches.push(courseBranch.sql);
    params.push(...courseBranch.params);
  }

  if (includeLabs) {
    const labBranch = buildLabBranch(filters);
    branches.push(labBranch.sql);
    params.push(...labBranch.params);
  }

  const combinedSql = branches.join('\nUNION ALL\n');

  const countSql = `SELECT COUNT(*) AS totalRecords FROM (${combinedSql}) AS catalog_count`;
  const [[countRow]] = await dbPool.query(countSql, params);
  const totalRecords = Number(countRow.totalRecords || 0);
  const totalPages = totalRecords === 0 ? 0 : Math.ceil(totalRecords / filters.limit);
  const offset = (filters.page - 1) * filters.limit;

  const dataSql = `
    SELECT
      type,
      name,
      code,
      effort,
      level,
      topic,
      premium,
      final_exam,
      comments,
      difficulty,
      skills,
      featured_for_smash
    FROM (${combinedSql}) AS catalog_items
    ORDER BY type ASC, code ASC, name ASC
    LIMIT ? OFFSET ?
  `;

  const [rows] = await dbPool.query(dataSql, [...params, filters.limit, offset]);

  return {
    data: rows.map(formatCatalogRow),
    pagination: {
      page: filters.page,
      limit: filters.limit,
      totalRecords,
      totalPages,
    },
  };
}

module.exports = {
  getCatalog,
  formatCatalogRow,
  escapeLike,
};

'use strict';

require('dotenv').config();
const fs = require('fs');
const path = require('path');
const ExcelJS = require('exceljs');
const { createImporterPool } = require('../src/config/db');

function extractCellValue(cell) {
  let val = cell.value;
  if (val && typeof val === 'object') {
    if (val.text !== undefined) val = val.text;
    else if (val.result !== undefined) val = val.result;
  }
  if (val === null || val === undefined) return null;
  if (typeof val === 'boolean') return val;
  const trimmed = String(val).trim();
  return trimmed === '' ? null : trimmed;
}

function parseBooleanStrict(value, fieldName, rowNum) {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') {
    const lower = value.toLowerCase();
    if (lower === 'true') return true;
    if (lower === 'false') return false;
  }
  throw new Error(`Invalid boolean for ${fieldName} at row ${rowNum}`);
}

function loadFeaturedConfig() {
  const configPath = path.resolve(__dirname, '..', 'featured-smash.json');
  const raw = fs.readFileSync(configPath, 'utf8');
  const parsed = JSON.parse(raw);
  return {
    courses: new Set((parsed.courses || []).map((c) => String(c).trim().toUpperCase())),
    guidedProjects: new Set(
      (parsed.guided_projects || []).map((c) => String(c).trim().toUpperCase())
    ),
  };
}

function getHeaderMap(worksheet) {
  const headerRow = worksheet.getRow(1);
  const map = new Map();
  headerRow.eachCell((cell, colNumber) => {
    const raw = extractCellValue(cell);
    if (raw !== null) {
      map.set(String(raw).trim(), colNumber);
    }
  });
  return map;
}

function parseCourses(worksheet, featuredCourses) {
  const headers = getHeaderMap(worksheet);
  const requiredHeaders = [
    'Course Name',
    'Code',
    'Effort',
    'Course level',
    'Topic',
    'Premium',
    'Final Exam',
    'Comments',
  ];
  for (const h of requiredHeaders) {
    if (!headers.has(h)) {
      throw new Error(`Missing expected header "${h}" in "${worksheet.name}"`);
    }
  }

  const records = [];
  const seenPairs = new Set();

  worksheet.eachRow((row, rowNum) => {
    if (rowNum === 1) return;

    const name = extractCellValue(row.getCell(headers.get('Course Name')));
    const code = extractCellValue(row.getCell(headers.get('Code')));
    const effort = extractCellValue(row.getCell(headers.get('Effort')));
    const level = extractCellValue(row.getCell(headers.get('Course level')));
    const topic = extractCellValue(row.getCell(headers.get('Topic')));
    const premiumRaw = extractCellValue(row.getCell(headers.get('Premium')));
    const finalExam = extractCellValue(row.getCell(headers.get('Final Exam')));
    const comments = extractCellValue(row.getCell(headers.get('Comments')));

    if (
      name === null &&
      code === null &&
      effort === null &&
      level === null &&
      topic === null &&
      premiumRaw === null &&
      finalExam === null &&
      comments === null
    ) {
      return;
    }

    if (!name || !code) {
      throw new Error(`Missing required Course Name or Code at row ${rowNum}`);
    }

    const pairKey = `${code.toLowerCase()}||${name.toLowerCase()}`;
    if (seenPairs.has(pairKey)) {
      throw new Error(`Duplicate (code, name) pair in courses at row ${rowNum}`);
    }
    seenPairs.add(pairKey);

    const premium = parseBooleanStrict(premiumRaw, 'Premium', rowNum);
    const featured = featuredCourses.has(code.toUpperCase());

    records.push({
      name,
      code,
      effort,
      level,
      topic,
      premium,
      finalExam,
      comments,
      featured_for_smash: featured,
    });
  });

  return records;
}

function parseGuidedProjects(worksheet, featuredProjects) {
  const headers = getHeaderMap(worksheet);
  const requiredHeaders = ['Labs', 'Code', 'Difficulty', 'Skills'];
  for (const h of requiredHeaders) {
    if (!headers.has(h)) {
      throw new Error(`Missing expected header "${h}" in "${worksheet.name}"`);
    }
  }

  const records = [];
  const seenPairs = new Set();

  worksheet.eachRow((row, rowNum) => {
    if (rowNum === 1) return;

    const name = extractCellValue(row.getCell(headers.get('Labs')));
    const code = extractCellValue(row.getCell(headers.get('Code')));
    const difficulty = extractCellValue(row.getCell(headers.get('Difficulty')));
    const skills = extractCellValue(row.getCell(headers.get('Skills')));

    if (name === null && code === null && difficulty === null && skills === null) {
      return;
    }

    if (!name || !code) {
      throw new Error(`Missing required Labs or Code at row ${rowNum}`);
    }

    const pairKey = `${code.toLowerCase()}||${name.toLowerCase()}`;
    if (seenPairs.has(pairKey)) {
      throw new Error(`Duplicate (code, name) pair in guided_projects at row ${rowNum}`);
    }
    seenPairs.add(pairKey);

    const featured = featuredProjects.has(code.toUpperCase());

    records.push({
      name,
      code,
      difficulty,
      skills,
      featured_for_smash: featured,
    });
  });

  return records;
}

async function importData() {
  const workbookPath = path.resolve(__dirname, '..', 'data', 'catalog.xlsx');
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(workbookPath);

  const coursesSheet = workbook.getWorksheet('IBM Courses (I)');
  const labsSheet = workbook.getWorksheet('Guided Projects');
  if (!coursesSheet || !labsSheet) {
    throw new Error('Required worksheets "IBM Courses (I)" or "Guided Projects" not found.');
  }

  const featured = loadFeaturedConfig();
  const courses = parseCourses(coursesSheet, featured.courses);
  const labs = parseGuidedProjects(labsSheet, featured.guidedProjects);

  const pool = createImporterPool();
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const courseSql = `
      INSERT INTO courses (
        name, code, effort, level, topic, premium, finalExam, comments, featured_for_smash
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        effort = VALUES(effort),
        level = VALUES(level),
        topic = VALUES(topic),
        premium = VALUES(premium),
        finalExam = VALUES(finalExam),
        comments = VALUES(comments),
        featured_for_smash = VALUES(featured_for_smash)
    `;

    for (const c of courses) {
      await connection.execute(courseSql, [
        c.name,
        c.code,
        c.effort,
        c.level,
        c.topic,
        c.premium,
        c.finalExam,
        c.comments,
        c.featured_for_smash,
      ]);
    }

    const labSql = `
      INSERT INTO guided_projects (
        name, code, difficulty, skills, featured_for_smash
      ) VALUES (?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        difficulty = VALUES(difficulty),
        skills = VALUES(skills),
        featured_for_smash = VALUES(featured_for_smash)
    `;

    for (const l of labs) {
      await connection.execute(labSql, [
        l.name,
        l.code,
        l.difficulty,
        l.skills,
        l.featured_for_smash,
      ]);
    }

    await connection.commit();
    console.log(
      `Import completed: ${courses.length} courses, ${labs.length} guided_projects, ${courses.length + labs.length} total.`
    );
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
    await pool.end();
  }
}

importData().catch((err) => {
  console.error('Data import failed:', err.message);
  process.exit(1);
});

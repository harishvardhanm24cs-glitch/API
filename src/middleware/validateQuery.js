'use strict';

const ALLOWED_PARAMS = new Set([
  'type',
  'search',
  'level',
  'topic',
  'premium',
  'featured_for_smash',
  'page',
  'limit',
]);

const ALLOWED_TYPES = new Set(['all', 'course', 'lab']);

const ALLOWED_LEVELS = new Map([
  ['beginner', 'Beginner'],
  ['intermediate', 'Intermediate'],
  ['advanced', 'Advanced'],
  ['expert', 'Expert'],
]);

function badRequest(message) {
  const err = new Error(message);
  err.statusCode = 400;
  return err;
}

function parseScalar(value, name) {
  if (typeof value !== 'string') {
    throw badRequest(`Query parameter "${name}" must be a single scalar value.`);
  }
  return value.trim();
}

function parseBooleanParam(value, name) {
  const scalar = parseScalar(value, name).toLowerCase();
  if (scalar === 'true') return true;
  if (scalar === 'false') return false;
  throw badRequest(`Query parameter "${name}" must be "true" or "false".`);
}

function parsePositiveIntParam(value, name, min, max) {
  const scalar = parseScalar(value, name);
  if (!/^\d+$/.test(scalar)) {
    throw badRequest(`Query parameter "${name}" must be a positive integer.`);
  }
  const num = Number(scalar);
  if (num < min || (max !== undefined && num > max)) {
    const rangeMsg = max !== undefined ? `between ${min} and ${max}` : `>= ${min}`;
    throw badRequest(`Query parameter "${name}" must be ${rangeMsg}.`);
  }
  return num;
}

function validateCatalogQuery(req, _res, next) {
  try {
    for (const key of Object.keys(req.query)) {
      if (!ALLOWED_PARAMS.has(key)) {
        throw badRequest(`Unsupported query parameter: "${key}".`);
      }
    }

    const type =
      req.query.type !== undefined ? parseScalar(req.query.type, 'type').toLowerCase() : 'all';
    if (!ALLOWED_TYPES.has(type)) {
      throw badRequest('Query parameter "type" must be one of: all, course, lab.');
    }

    const searchRaw =
      req.query.search !== undefined ? parseScalar(req.query.search, 'search') : null;
    const search = searchRaw === '' ? null : searchRaw;

    let level = null;
    if (req.query.level !== undefined) {
      const levelRaw = parseScalar(req.query.level, 'level');
      const canonicalLevel = ALLOWED_LEVELS.get(levelRaw.toLowerCase());
      if (!canonicalLevel) {
        throw badRequest(
          'Query parameter "level" must be one of: Beginner, Intermediate, Advanced, Expert.'
        );
      }
      level = canonicalLevel;
    }

    const topicRaw =
      req.query.topic !== undefined ? parseScalar(req.query.topic, 'topic') : null;
    const topic = topicRaw === '' ? null : topicRaw;

    const premium =
      req.query.premium !== undefined ? parseBooleanParam(req.query.premium, 'premium') : undefined;

    if (premium !== undefined && type === 'lab') {
      throw badRequest('Query parameter "premium" applies only to courses and cannot be used with type=lab.');
    }

    const featuredForSmash =
      req.query.featured_for_smash !== undefined
        ? parseBooleanParam(req.query.featured_for_smash, 'featured_for_smash')
        : undefined;

    const page =
      req.query.page !== undefined ? parsePositiveIntParam(req.query.page, 'page', 1) : 1;

    const limit =
      req.query.limit !== undefined ? parsePositiveIntParam(req.query.limit, 'limit', 1, 100) : 20;

    req.validatedQuery = {
      type,
      search,
      level,
      topic,
      premium,
      featured_for_smash: featuredForSmash,
      page,
      limit,
    };

    return next();
  } catch (err) {
    return next(err);
  }
}

module.exports = validateCatalogQuery;

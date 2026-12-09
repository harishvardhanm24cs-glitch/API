'use strict';

const catalogService = require('../services/catalogService');

async function getCatalog(req, res, next) {
  try {
    const result = await catalogService.getCatalog(req.validatedQuery);
    return res.status(200).json({
      success: true,
      message: 'Catalogue data fetched successfully',
      data: result.data,
      pagination: result.pagination,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getCatalog,
};

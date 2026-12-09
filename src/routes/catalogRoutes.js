'use strict';

const express = require('express');
const authenticate = require('../middleware/auth');
const validateCatalogQuery = require('../middleware/validateQuery');
const catalogController = require('../controllers/catalogController');

const router = express.Router();

router.get('/', authenticate, validateCatalogQuery, catalogController.getCatalog);

module.exports = router;

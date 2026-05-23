'use strict';

const express = require('express');
const router = express.Router();
const { protect, adminOnly } = require('../middleware/authMiddleware');
const payrollController = require('../controllers/payrollController');

router.use(protect);
router.use(adminOnly);

router.post('/generate', payrollController.generatePayroll);
router.post('/run', payrollController.runPayroll);

module.exports = router;

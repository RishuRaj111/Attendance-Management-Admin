'use strict';

const express = require('express');
const router = express.Router();
const { protect, adminOnly } = require('../middleware/authMiddleware');
const payslipController = require('../controllers/payslipController');

router.use(protect);
router.use(adminOnly);

router.get('/:employeeId', payslipController.getPayslip);
router.post('/send', payslipController.sendPayslip);

module.exports = router;

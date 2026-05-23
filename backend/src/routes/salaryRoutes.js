'use strict';

const express = require('express');
const router = express.Router();
const { protect, adminOnly } = require('../middleware/authMiddleware');
const salaryController = require('../controllers/salaryController');

router.use(protect);
router.use(adminOnly);

router.get('/:employeeId', salaryController.getSalary);
router.put('/:employeeId', salaryController.updateSalary);

module.exports = router;

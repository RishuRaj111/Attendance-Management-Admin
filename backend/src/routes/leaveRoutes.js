'use strict';

const express = require('express');
const router = express.Router();
const { protect, authorizeRole } = require('../middleware/authMiddleware');
const leaveController = require('../controllers/leaveController');

router.use(protect);

router.post('/apply', leaveController.applyLeave);
router.get('/my', leaveController.getMyLeaves);
router.get('/balance', leaveController.getLeaveBalance);
router.put('/approve', authorizeRole('admin', 'supervisor'), leaveController.approveLeave);

module.exports = router;

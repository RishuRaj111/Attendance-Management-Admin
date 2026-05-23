// src/routes/analyticsRoutes.js
const express = require('express');
const router = express.Router();
const { protect, authorizeRole } = require('../middleware/authMiddleware');
const analyticsController = require('../controllers/analyticsController');

// Protect all analytics routes
router.use(protect);

// Attendance Analytics
router.get('/attendance/trends', analyticsController.attendanceTrends);
router.get('/attendance/late-arrivals', analyticsController.lateArrivals);
router.get('/attendance/overtime', analyticsController.overtime);
router.get('/attendance/rate', analyticsController.attendanceRate);
router.get('/attendance/heatmap', analyticsController.attendanceHeatmap);

// Leave Analytics
router.get('/leave/usage', analyticsController.leaveUsage);
router.get('/leave/trends', analyticsController.leaveTrends);
router.get('/leave/balance-summary', analyticsController.leaveBalanceSummary);
router.get('/leave/utilization', analyticsController.leaveUtilization);

// Payroll Analytics
router.get('/payroll/trends', analyticsController.payrollTrends);
router.get('/payroll/components', analyticsController.payrollComponents);
router.get('/payroll/budget', analyticsController.payrollBudget);
router.get('/payroll/summary', analyticsController.payrollSummary);

// Unit/Department Performance (Admin & Supervisors)
router.get('/unit/comparison', analyticsController.unitComparison);
router.get('/unit/performance', analyticsController.unitPerformance);
router.get('/employee/top-performers', analyticsController.topPerformers);

module.exports = router;

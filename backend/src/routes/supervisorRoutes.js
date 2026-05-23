const express = require('express');
const router = express.Router();
const { protect, authorizeRole, checkUnitAccess } = require('../middleware/authMiddleware');
const supervisorController = require('../controllers/supervisorController');
const leaveController = require('../controllers/leaveController');

// All routes require login and supervisor role
router.use(protect);
router.use(authorizeRole('supervisor'));

// Get assigned units
router.get('/units', supervisorController.getAssignedUnits);

// Get employees (optional ?unit= query, handles filtering)
router.get('/employees', supervisorController.getEmployees);

// Daily Attendance: Requires unit
router.get('/attendance/today', checkUnitAccess, supervisorController.getDailyAttendance);

// Monthly Attendance: Requires unit
router.get('/attendance/monthly', checkUnitAccess, supervisorController.getMonthlyAttendance);

// Modify Attendance
// checkUnitAccess typically checks query/body unit_code.
// modifyAttendance takes employee_id. We manually check unit inside controller.
router.put('/attendance/modify', supervisorController.modifyAttendance);

// Apply Leave
router.post('/leave/apply', leaveController.applyLeave);

module.exports = router;

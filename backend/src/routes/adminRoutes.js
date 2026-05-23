const express = require('express');
const router = express.Router();
const { protect, adminOnly, authorizeRole } = require('../middleware/authMiddleware');
const adminController = require('../controllers/adminController');
const announce = require("../controllers/announcementController");

// GET ALL EMPLOYEES
router.get('/employees', protect, adminOnly, adminController.getAllEmployees);

router.get(
  '/employee/:id',
  protect,
  authorizeRole('admin', 'supervisor'),
  adminController.getEmployeeDetails
);

router.get(
  '/attendance/today',
  protect,
  adminOnly,
  adminController.getTodayAttendance
);

router.get(
  '/attendance/month',
  protect,
  adminOnly,
  adminController.getMonthlyAttendanceAll
);

router.put(
  '/employee/:id',
  protect,
  adminOnly,
  adminController.updateEmployee
);

router.get(
  "/attendance/today-summary",
  protect,
  adminOnly,
  adminController.getTodaySummary
);

router.get(
  "/employee/:id/attendance",
  protect,
  adminOnly,
  adminController.getEmployeeMonthlyAttendance
);

router.get(
  "/unit/:unitCode/attendance",
  protect,
  adminOnly,
  adminController.getUnitMonthlyAttendance
);

// Announcement management routes
router.post("/announcement", protect, adminOnly, announce.createAnnouncement);
router.put("/announcement/:id", protect, adminOnly, announce.updateAnnouncement);
router.delete("/announcement/:id", protect, adminOnly, announce.deleteAnnouncement);

// UNIT MANAGEMENT ROUTES
const unitController = require('../controllers/unitController');
router.post('/units', protect, adminOnly, unitController.createUnit);
router.get('/units', protect, adminOnly, unitController.getAllUnits);
router.put('/units/:id', protect, adminOnly, unitController.updateUnit);
router.delete('/units/:id', protect, adminOnly, unitController.deleteUnit);

// SUPERVISOR MANAGEMENT
const adminSupController = require('../controllers/adminSupervisorController');
router.get('/supervisors/:id/units', protect, adminOnly, adminSupController.getSupervisorUnits);
router.post('/supervisors/:id/units', protect, adminOnly, adminSupController.addUnitToSupervisor);
router.delete('/supervisors/:id/units/:unitCode', protect, adminOnly, adminSupController.removeUnitFromSupervisor);

const leavePolicyController = require('../controllers/leavePolicyController');
router.get('/leave-policy', protect, adminOnly, leavePolicyController.getPolicies);
router.put('/leave-policy', protect, adminOnly, leavePolicyController.savePolicies);
router.get('/leave-policy/breakdown', protect, adminOnly, leavePolicyController.getBreakdown);
router.post('/leave-policy/credit', protect, adminOnly, leavePolicyController.addLeaveCredit);

module.exports = router;

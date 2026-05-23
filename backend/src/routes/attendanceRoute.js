// src/routes/attendanceRoutes.js
const express = require('express');
const router = express.Router();
const attendanceController = require('../controllers/attendanceController');
const { protect, employeeOnly } = require('../middleware/authMiddleware');
const { body, query } = require('express-validator');
const announce = require("../controllers/announcementController");




// POST /api/attendance/check-in
router.post('/check-in', protect, employeeOnly,
    [
    body('latitude').notEmpty().withMessage('latitude is required'),
    body('longitude').notEmpty().withMessage('longitude is required')
  ],
    attendanceController.checkIn);

// POST /api/attendance/check-out
router.post('/check-out', protect, employeeOnly,
    [
    body('latitude').notEmpty().withMessage('latitude is required'),
    body('longitude').notEmpty().withMessage('longitude is required')
   ],
   attendanceController.checkOut);

// GET /api/attendance/today
router.get('/today', protect, employeeOnly, attendanceController.getTodayAttendance);

// GET /api/attendance/month
router.get('/month', protect, employeeOnly,
    [
    query('month').notEmpty().withMessage('month is required'),
    query('year').notEmpty().withMessage('year is required')
  ], attendanceController.getMonthlyAttendance);

// GET /api/attendance/status
router.get('/status', protect, employeeOnly, attendanceController.getStatus);

router.get("/announcement", protect, employeeOnly, announce.getActiveAnnouncement);

module.exports = router;

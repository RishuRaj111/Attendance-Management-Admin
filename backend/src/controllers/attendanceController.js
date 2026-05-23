// src/controllers/attendanceController.js
const { Attendance } = require('../models');
const { Op } = require('sequelize');
const { getDistanceInMeters } = require('../utils/location');
const { findApprovedLeaveOnDate, getApprovedLeavesForRange, dateOnly } = require('../utils/leaveUtils');

// helper: get today's date string in YYYY-MM-DD (DATEONLY format)
const getTodayDate = () => new Date().toISOString().slice(0, 10);

const ALLOWED_RADIUS_METERS = 100; 

// POST /api/attendance/check-in
exports.checkIn = async (req, res) => {
  try {
    // ensure user is active
    if (!req.user.status) {
      return res.status(403).json({ message: 'Your account is disabled by admin.' });
    }

    const userId = req.user.id;
    const today = getTodayDate();

    // Validate incoming coordinates
    const { latitude: latStr, longitude: lngStr } = req.body;

    if (
      latStr === undefined ||
      lngStr === undefined ||
      latStr === null ||
      lngStr === null ||
      latStr === '' ||
      lngStr === ''
    ) {
      return res.status(400).json({ message: 'Latitude and longitude are required for check-in.' });
    }

    const lat = parseFloat(latStr);
    const lng = parseFloat(lngStr);

    if (Number.isNaN(lat) || Number.isNaN(lng)) {
      return res.status(400).json({ message: 'Latitude and longitude must be valid numbers.' });
    }

    // Ensure user has a registered unit location
    const unitLat = req.user.latitude;
    const unitLng = req.user.longitude;
    if (unitLat === null || unitLng === null || unitLat === undefined || unitLng === undefined) {
      return res.status(400).json({ message: 'Your assigned unit does not have a configured location.' });
    }

    // Calculate distance to assigned unit
    const distance = getDistanceInMeters(lat, lng, unitLat, unitLng);

    if (distance === Infinity) {
      return res.status(400).json({ message: 'Cannot calculate distance. Invalid coordinates.' });
    }

    if (distance > ALLOWED_RADIUS_METERS) {
      return res.status(403).json({
        message: `You are too far from your assigned unit location. Distance: ${Math.round(distance)} meters. Allowed: ${ALLOWED_RADIUS_METERS} meters.`
      });
    }

    // Check if attendance record already exists for today
    const existing = await Attendance.findOne({
      where: { user_id: userId, date: today }
    });

    if (existing && existing.check_in_time) {
      return res.status(400).json({ message: 'You have already checked in today.' });
    }

    if (existing && !existing.check_in_time) {
      // record exists but no check-in (rare) — update it
      existing.check_in_time = new Date();
      await existing.save();
      return res.status(200).json({ message: 'Check-in recorded (updated).', attendance: existing });
    }

    // create a fresh attendance row (we are NOT storing GPS per C:3)
    const attendance = await Attendance.create({
      user_id: userId,
      date: today,
      check_in_time: new Date(),
      check_out_time: null,
      status: 'Present'
    });

    return res.status(201).json({ message: 'Check-in successful.', attendance });
  } catch (err) {
    console.error('Check-in error:', err);
    return res.status(500).json({ message: 'Server error during check-in.' });
  }
};
// POST /api/attendance/check-out
exports.checkOut = async (req, res) => {
  try {
    // ensure user is active
    if (!req.user.status) {
      return res.status(403).json({ message: 'Your account is disabled by admin.' });
    }

    const userId = req.user.id;
    const today = getTodayDate();

    // Validate incoming coordinates for checkout as well (B:1)
    const { latitude: latStr, longitude: lngStr } = req.body;

    if (
      latStr === undefined ||
      lngStr === undefined ||
      latStr === null ||
      lngStr === null ||
      latStr === '' ||
      lngStr === ''
    ) {
      return res.status(400).json({ message: 'Latitude and longitude are required for check-out.' });
    }

    const lat = parseFloat(latStr);
    const lng = parseFloat(lngStr);

    if (Number.isNaN(lat) || Number.isNaN(lng)) {
      return res.status(400).json({ message: 'Latitude and longitude must be valid numbers.' });
    }

    // Ensure user has a registered unit location
    const unitLat = req.user.latitude;
    const unitLng = req.user.longitude;
    if (unitLat === null || unitLng === null || unitLat === undefined || unitLng === undefined) {
      return res.status(400).json({ message: 'Your assigned unit does not have a configured location.' });
    }

    // Calculate distance to assigned unit
    const distance = getDistanceInMeters(lat, lng, unitLat, unitLng);

    if (distance === Infinity) {
      return res.status(400).json({ message: 'Cannot calculate distance. Invalid coordinates.' });
    }

    if (distance > ALLOWED_RADIUS_METERS) {
      return res.status(403).json({
        message: `You are too far from your assigned unit location. Distance: ${Math.round(distance)} meters. Allowed: ${ALLOWED_RADIUS_METERS} meters.`
      });
    }

    // find today's attendance
    const attendance = await Attendance.findOne({
      where: { user_id: userId, date: today }
    });

    if (!attendance || !attendance.check_in_time) {
      return res.status(400).json({ message: 'Cannot check out: no check-in found for today.' });
    }

    if (attendance.check_out_time) {
      return res.status(400).json({ message: 'You have already checked out today.' });
    }

    attendance.check_out_time = new Date();

    // Optionally, compute worked duration here and update status if needed
    await attendance.save();

    return res.status(200).json({ message: 'Check-out successful.', attendance });
  } catch (err) {
    console.error('Check-out error:', err);
    return res.status(500).json({ message: 'Server error during check-out.' });
  }
};


// GET /api/attendance/today
exports.getTodayAttendance = async (req, res) => {
  try {
     if (!req.user.status) {
        return res.status(403).json({ message: 'Your account is disabled by admin.' });
    }
    const userId = req.user.id;
    const today = getTodayDate();

    const attendance = await Attendance.findOne({
      where: { user_id: userId, date: today }
    });

    const approvedLeave = attendance
      ? null
      : await findApprovedLeaveOnDate(userId, today);

    const status = !attendance
      ? (approvedLeave ? 'on_leave' : 'not_checked_in')
      : attendance.check_out_time
      ? 'checked_out'
      : 'checked_in';

    return res.json({
      date: today,
      attendance,
      status,
      leave: approvedLeave || null
    });
  } catch (err) {
    console.error('Get today attendance error:', err);
    return res.status(500).json({ message: 'Server error fetching today attendance.' });
  }
};

// GET /api/attendance/month?month=11&year=2025
exports.getMonthlyAttendance = async (req, res) => {
  try {
    if (!req.user.status) {
        return res.status(403).json({ message: 'Your account is disabled by admin.' });
    }
    const userId = req.user.id;
    const month = parseInt(req.query.month, 10); // 1-12
    const year = parseInt(req.query.year, 10);

    if (!month || !year) {
      return res.status(400).json({ message: 'Please provide month and year query params.' });
    }

    // Build date range e.g., 2025-11-01 to 2025-11-30
    const start = new Date(year, month - 1, 1).toISOString().slice(0, 10);
    const end = new Date(year, month, 0).toISOString().slice(0, 10); // last day of month

    const records = await Attendance.findAll({
      where: {
        user_id: userId,
        date: {
          [Op.between]: [start, end]
        }
      },
      order: [['date', 'ASC']]
    });

    const approvedLeaves = await getApprovedLeavesForRange({
      employeeIds: [userId],
      fromDate: start,
      toDate: end,
    });

    const recordMap = new Map(records.map((row) => [dateOnly(row.date), row]));
    for (const leave of approvedLeaves) {
      const startDate = dateOnly(leave.from_date);
      const endDate = dateOnly(leave.to_date);
      let current = new Date(`${startDate}T00:00:00Z`);
      const last = new Date(`${endDate}T00:00:00Z`);

      while (current <= last) {
        const dateKey = current.toISOString().slice(0, 10);
        if (!recordMap.has(dateKey)) {
          recordMap.set(dateKey, {
            id: `leave-${leave.id}-${dateKey}`,
            user_id: userId,
            date: dateKey,
            check_in_time: null,
            check_out_time: null,
            status: 'Leave',
            leave,
            isLeave: true,
          });
        }
        current = new Date(current.getTime() + 86400000);
      }
    }

    const mergedRecords = Array.from(recordMap.values()).sort((a, b) => {
      const aDate = new Date(a.date).getTime();
      const bDate = new Date(b.date).getTime();
      return aDate - bDate;
    });

    return res.json({ month, year, records: mergedRecords });
  } catch (err) {
    console.error('Get monthly attendance error:', err);
    return res.status(500).json({ message: 'Server error fetching monthly attendance.' });
  }
};

// GET /api/attendance/status
exports.getStatus = async (req, res) => {
  try {
    if (!req.user.status) {
        return res.status(403).json({ message: 'Your account is disabled by admin.' });
    }
    const userId = req.user.id;
    const today = getTodayDate();

    const attendance = await Attendance.findOne({
      where: { user_id: userId, date: today }
    });

    const approvedLeave = attendance
      ? null
      : await findApprovedLeaveOnDate(userId, today);

    const status = !attendance
      ? (approvedLeave ? 'on_leave' : 'not_checked_in')
      : attendance.check_out_time
      ? 'checked_out'
      : 'checked_in';

    return res.json({ status, attendance, leave: approvedLeave || null });
  } catch (err) {
    console.error('Get status error:', err);
    return res.status(500).json({ message: 'Server error fetching status.' });
  }
};

// src/app.js
const express = require('express');
const morgan = require('morgan');
const cors = require('cors');
const path = require('path');
const attendanceRoutes = require('./routes/attendanceRoute');
const leaveRoutes = require('./routes/leaveRoutes');

const authRoutes = require('./routes/authRoutes');

const app = express();


// middleware
app.use(morgan('dev'));
app.use(cors());
app.use(express.json());
app.use('/payslips', express.static(path.join(__dirname, '..', 'storage', 'payslips')));

// routes
app.use('/api/auth', authRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/leave', leaveRoutes);
app.use('/api/salary', require('./routes/salaryRoutes'));
app.use('/api/payroll', require('./routes/payrollRoutes'));
app.use('/api/payslip', require('./routes/payslipRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));
app.use('/api/supervisor', require('./routes/supervisorRoutes'));
app.use('/api/analytics', require('./routes/analyticsRoutes'));


// health route
app.get('/', (req, res) => {
  res.json({ ok: true, message: 'Attendance backend up' });
});

module.exports = app;

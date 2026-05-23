'use strict';

const { User } = require('../models');
const { calculateSalary, upsertPayroll } = require('../utils/payrollCalculator');

const parseMonthYear = (req) => {
  const month = Number(req.body.month || req.query.month);
  const year = Number(req.body.year || req.query.year);
  if (!month || !year) {
    return null;
  }
  return { month, year };
};

const buildOptions = (req) => ({
  late_penalty_per_day: req.body.late_penalty_per_day ?? req.query.late_penalty_per_day,
  late_start_time: req.body.late_start_time ?? req.query.late_start_time,
  overtime_rate_multiplier: req.body.overtime_rate_multiplier ?? req.query.overtime_rate_multiplier,
});

const runPayrollBatch = async ({
  month,
  year,
  employeeId = null,
  options = {},
}) => {
  const userWhere = { role: 'employee' };
  if (employeeId) {
    userWhere.id = employeeId;
  }

  const employees = await User.findAll({
    where: userWhere,
    attributes: ['id', 'name', 'email', 'role'],
    order: [['id', 'ASC']],
  });

  if (!employees.length) {
    const err = new Error('No employees found for payroll generation.');
    err.statusCode = 404;
    throw err;
  }

  const payrollResults = [];

  for (const employee of employees) {
    const result = await calculateSalary(employee.id, month, year, options);
    const record = await upsertPayroll(employee.id, month, year, result);
    payrollResults.push({
      employee: result.employee,
      calculation: result,
      payroll: record,
    });
  }

  return {
    message: 'Payroll generated successfully.',
    month,
    year,
    count: payrollResults.length,
    results: payrollResults,
  };
};

const handlePayrollRequest = async (req, res, monthYearResolver) => {
  try {
    const monthYear = monthYearResolver();
    if (!monthYear || !monthYear.month || !monthYear.year) {
      return res.status(400).json({ message: 'month and year are required.' });
    }

    const response = await runPayrollBatch({
      month: monthYear.month,
      year: monthYear.year,
      employeeId: req.body.employee_id || req.query.employee_id || null,
      options: buildOptions(req),
    });

    return res.status(201).json(response);
  } catch (error) {
    console.error('payroll handler error:', error);
    if (error.statusCode) {
      return res.status(error.statusCode).json({ message: error.message });
    }
    if (error.message === 'Employee not found' || error.message === 'Salary structure not configured for this employee') {
      return res.status(400).json({ message: error.message });
    }
    return res.status(500).json({ message: 'Server error' });
  }
};

exports.generatePayroll = async (req, res) => {
  return handlePayrollRequest(req, res, () => parseMonthYear(req));
};

exports.runPayroll = async (req, res) => {
  return handlePayrollRequest(req, res, () => {
    const requestedMonth = Number(req.body.month || req.query.month);
    const requestedYear = Number(req.body.year || req.query.year);

    if (requestedMonth && requestedYear) {
      return { month: requestedMonth, year: requestedYear };
    }

    const now = new Date();
    const previous = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    return {
      month: previous.getMonth() + 1,
      year: previous.getFullYear(),
    };
  });
};

exports.runPayrollBatch = runPayrollBatch;

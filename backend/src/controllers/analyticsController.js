// src/controllers/analyticsController.js
const { Attendance, EmployeeLeave, Payroll, User, Unit, LeaveType, EmployeeSalary, LeavePolicy, LeaveBalance } = require('../models');
const { Op, sequelize } = require('sequelize');

// Helper: Validate date range
const validateDateRange = (startDate, endDate, maxDays = 365) => {
  const start = new Date(startDate);
  const end = new Date(endDate);

  if (isNaN(start.getTime()) || isNaN(end.getTime())) {
    throw new Error('Invalid date format');
  }

  if (start > end) {
    throw new Error('Start date cannot be after end date');
  }

  const daysDiff = Math.ceil((end - start) / (1000 * 60 * 60 * 24));
  if (daysDiff > maxDays) {
    throw new Error(`Date range cannot exceed ${maxDays} days`);
  }

  return { start, end };
};

// Helper: Filter by unit for supervisors
const getUnitFilter = (req, unitCode) => {
  if (req.user.role === 'admin') return {};
  if (req.user.role === 'supervisor') {
    if (!req.user.units || !req.user.units.includes(unitCode)) {
      throw new Error('Access denied to this unit');
    }
  }
  return unitCode ? { unit_code: unitCode } : {};
};

// ==================== ATTENDANCE ANALYTICS ====================

// GET /api/analytics/attendance/trends
exports.attendanceTrends = async (req, res) => {
  try {
    const { startDate, endDate, unitCode } = req.query;

    if (!startDate || !endDate) {
      return res.status(400).json({ message: 'startDate and endDate are required' });
    }

    const { start, end } = validateDateRange(startDate, endDate);

    // Get unit filter
    const unitFilter = unitCode ? getUnitFilter(req, unitCode) : {};

    // Get all users in the unit (if specified)
    const users = await User.findAll({
      where: {
        role: 'employee',
        status: true,
        ...unitFilter,
      },
      attributes: ['id'],
    });

    const userIds = users.map(u => u.id);

    if (userIds.length === 0) {
      return res.json([]);
    }

    // Get attendance data grouped by date
    const data = await Attendance.findAll({
      where: {
        user_id: { [Op.in]: userIds },
        date: { [Op.between]: [startDate, endDate] },
      },
      attributes: ['date', 'status'],
      raw: true,
    });

    // Group by date and count statuses
    const trends = {};
    data.forEach(record => {
      if (!trends[record.date]) {
        trends[record.date] = { Present: 0, Absent: 0, 'Half-day': 0 };
      }
      trends[record.date][record.status]++;
    });

    // Convert to array format
    const result = Object.keys(trends)
      .sort()
      .map(date => ({
        date,
        Present: trends[date].Present,
        Absent: trends[date].Absent,
        HalfDay: trends[date]['Half-day'],
      }));

    res.json(result);
  } catch (error) {
    console.error('Attendance trends error:', error);
    res.status(400).json({ message: error.message });
  }
};

// GET /api/analytics/attendance/late-arrivals
exports.lateArrivals = async (req, res) => {
  try {
    const { startDate, endDate, unitCode } = req.query;

    if (!startDate || !endDate) {
      return res.status(400).json({ message: 'startDate and endDate are required' });
    }

    const { start, end } = validateDateRange(startDate, endDate);
    const unitFilter = unitCode ? getUnitFilter(req, unitCode) : {};

    // Get users
    const users = await User.findAll({
      where: { role: 'employee', status: true, ...unitFilter },
      attributes: ['id', 'name', 'emp_code'],
    });

    const userIds = users.map(u => u.id);

    if (userIds.length === 0) {
      return res.json([]);
    }

    // Get late arrivals (check_in_time after 9 AM)
    const lateData = await Attendance.findAll({
      where: {
        user_id: { [Op.in]: userIds },
        date: { [Op.between]: [startDate, endDate] },
        check_in_time: { [Op.ne]: null },
      },
      include: [{ model: User, attributes: ['name', 'emp_code'] }],
      raw: true,
    });

    // Filter for late arrivals (after 9:00 AM)
    const lateArrivals = {};
    lateData.forEach(record => {
      const hour = new Date(record.check_in_time).getHours();
      if (hour >= 9) {
        const userId = record.user_id;
        if (!lateArrivals[userId]) {
          lateArrivals[userId] = {
            employeeId: userId,
            name: record['User.name'],
            empCode: record['User.emp_code'],
            count: 0,
          };
        }
        lateArrivals[userId].count++;
      }
    });

    const result = Object.values(lateArrivals).sort((a, b) => b.count - a.count);
    res.json(result);
  } catch (error) {
    console.error('Late arrivals error:', error);
    res.status(400).json({ message: error.message });
  }
};

// GET /api/analytics/attendance/overtime
exports.overtime = async (req, res) => {
  try {
    const { startDate, endDate, unitCode } = req.query;

    if (!startDate || !endDate) {
      return res.status(400).json({ message: 'startDate and endDate are required' });
    }

    const { start, end } = validateDateRange(startDate, endDate);
    const unitFilter = unitCode ? getUnitFilter(req, unitCode) : {};

    const users = await User.findAll({
      where: { role: 'employee', status: true, ...unitFilter },
      attributes: ['id', 'name', 'emp_code'],
    });

    const userIds = users.map(u => u.id);

    if (userIds.length === 0) {
      return res.json([]);
    }

    const data = await Attendance.findAll({
      where: {
        user_id: { [Op.in]: userIds },
        date: { [Op.between]: [startDate, endDate] },
      },
      include: [{ model: User, attributes: ['name', 'emp_code'] }],
      raw: true,
    });

    const overtimeMap = {};
    data.forEach(record => {
      if (record.check_in_time && record.check_out_time) {
        const checkIn = new Date(record.check_in_time);
        const checkOut = new Date(record.check_out_time);
        const hoursWorked = (checkOut - checkIn) / (1000 * 60 * 60);

        if (hoursWorked > 9) {
          const userId = record.user_id;
          if (!overtimeMap[userId]) {
            overtimeMap[userId] = {
              employeeId: userId,
              name: record['User.name'],
              empCode: record['User.emp_code'],
              totalOvertimeHours: 0,
              daysWithOvertime: 0,
            };
          }
          overtimeMap[userId].totalOvertimeHours += (hoursWorked - 9);
          overtimeMap[userId].daysWithOvertime++;
        }
      }
    });

    const result = Object.values(overtimeMap)
      .map(item => ({
        ...item,
        avgOvertimeHours: (item.totalOvertimeHours / item.daysWithOvertime).toFixed(2),
      }))
      .sort((a, b) => b.totalOvertimeHours - a.totalOvertimeHours);

    res.json(result);
  } catch (error) {
    console.error('Overtime error:', error);
    res.status(400).json({ message: error.message });
  }
};

// GET /api/analytics/attendance/rate
exports.attendanceRate = async (req, res) => {
  try {
    const { startDate, endDate, unitCode } = req.query;

    if (!startDate || !endDate) {
      return res.status(400).json({ message: 'startDate and endDate are required' });
    }

    const { start, end } = validateDateRange(startDate, endDate);
    const unitFilter = unitCode ? getUnitFilter(req, unitCode) : {};

    const users = await User.findAll({
      where: { role: 'employee', status: true, ...unitFilter },
      attributes: ['id'],
    });

    const userIds = users.map(u => u.id);

    if (userIds.length === 0) {
      return res.json({ attendanceRate: 0, metrics: {} });
    }

    const data = await Attendance.findAll({
      where: {
        user_id: { [Op.in]: userIds },
        date: { [Op.between]: [startDate, endDate] },
      },
      attributes: ['status'],
      raw: true,
    });

    const total = data.length;
    let present = 0, absent = 0, halfDay = 0;

    data.forEach(record => {
      if (record.status === 'Present') present++;
      else if (record.status === 'Absent') absent++;
      else if (record.status === 'Half-day') halfDay++;
    });

    const attendanceRate = total > 0 ? ((present + halfDay * 0.5) / total * 100).toFixed(2) : 0;

    res.json({
      attendanceRate: parseFloat(attendanceRate),
      metrics: {
        present,
        absent,
        halfDay,
        total,
      },
    });
  } catch (error) {
    console.error('Attendance rate error:', error);
    res.status(400).json({ message: error.message });
  }
};

// GET /api/analytics/attendance/heatmap
exports.attendanceHeatmap = async (req, res) => {
  try {
    const { startDate, endDate, employeeId, unitCode } = req.query;

    if (!startDate || !endDate) {
      return res.status(400).json({ message: 'startDate and endDate are required' });
    }

    const { start, end } = validateDateRange(startDate, endDate);

    let userFilter = { role: 'employee', status: true };

    if (employeeId) {
      userFilter.id = employeeId;
    } else if (unitCode) {
      const unitCheckFilter = getUnitFilter(req, unitCode);
      userFilter = { ...userFilter, ...unitCheckFilter };
    }

    const users = await User.findAll({
      where: userFilter,
      attributes: ['id', 'name'],
    });

    const userIds = users.map(u => u.id);

    if (userIds.length === 0) {
      return res.json([]);
    }

    const data = await Attendance.findAll({
      where: {
        user_id: { [Op.in]: userIds },
        date: { [Op.between]: [startDate, endDate] },
      },
      raw: true,
    });

    const result = data.map(record => ({
      date: record.date,
      userId: record.user_id,
      status: record.status,
    }));

    res.json(result);
  } catch (error) {
    console.error('Attendance heatmap error:', error);
    res.status(400).json({ message: error.message });
  }
};

// ==================== LEAVE ANALYTICS ====================

// GET /api/analytics/leave/usage
exports.leaveUsage = async (req, res) => {
  try {
    const { startDate, endDate, unitCode } = req.query;

    if (!startDate || !endDate) {
      return res.status(400).json({ message: 'startDate and endDate are required' });
    }

    const { start, end } = validateDateRange(startDate, endDate);
    const unitFilter = unitCode ? getUnitFilter(req, unitCode) : {};

    const users = await User.findAll({
      where: { role: 'employee', status: true, ...unitFilter },
      attributes: ['id'],
    });

    const userIds = users.map(u => u.id);

    if (userIds.length === 0) {
      return res.json([]);
    }

    const leaves = await EmployeeLeave.findAll({
      where: {
        employee_id: { [Op.in]: userIds },
        from_date: { [Op.lte]: endDate },
        to_date: { [Op.gte]: startDate },
        status: 'approved',
      },
      include: [{ model: LeaveType, attributes: ['name'] }],
      raw: true,
    });

    const usage = {};
    leaves.forEach(leave => {
      const leaveType = leave['LeaveType.name'] || 'Unknown';
      usage[leaveType] = (usage[leaveType] || 0) + 1;
    });

    const result = Object.keys(usage).map(leaveType => ({
      leaveType,
      count: usage[leaveType],
    }));

    res.json(result);
  } catch (error) {
    console.error('Leave usage error:', error);
    res.status(400).json({ message: error.message });
  }
};

// GET /api/analytics/leave/trends
exports.leaveTrends = async (req, res) => {
  try {
    const { startDate, endDate, unitCode } = req.query;

    if (!startDate || !endDate) {
      return res.status(400).json({ message: 'startDate and endDate are required' });
    }

    const { start, end } = validateDateRange(startDate, endDate);
    const unitFilter = unitCode ? getUnitFilter(req, unitCode) : {};

    const users = await User.findAll({
      where: { role: 'employee', status: true, ...unitFilter },
      attributes: ['id'],
    });

    const userIds = users.map(u => u.id);

    if (userIds.length === 0) {
      return res.json([]);
    }

    const leaves = await EmployeeLeave.findAll({
      where: {
        employee_id: { [Op.in]: userIds },
        from_date: { [Op.between]: [startDate, endDate] },
        status: 'approved',
      },
      attributes: ['from_date'],
      raw: true,
    });

    const trends = {};
    leaves.forEach(leave => {
      const yearMonth = leave.from_date.toString().substring(0, 7);
      trends[yearMonth] = (trends[yearMonth] || 0) + 1;
    });

    const result = Object.keys(trends)
      .sort()
      .map(yearMonth => ({
        month: yearMonth,
        count: trends[yearMonth],
      }));

    res.json(result);
  } catch (error) {
    console.error('Leave trends error:', error);
    res.status(400).json({ message: error.message });
  }
};

// GET /api/analytics/leave/balance-summary
exports.leaveBalanceSummary = async (req, res) => {
  try {
    const { unitCode } = req.query;
    const unitFilter = unitCode ? getUnitFilter(req, unitCode) : {};

    const users = await User.findAll({
      where: { role: 'employee', status: true, ...unitFilter },
      attributes: ['id', 'name', 'emp_code'],
    });

    const userIds = users.map(u => u.id);

    if (userIds.length === 0) {
      return res.json([]);
    }

    const balances = await LeaveBalance.findAll({
      where: {
        employee_id: { [Op.in]: userIds },
      },
      include: [
        { model: LeaveType, attributes: ['name'] },
        { model: User, attributes: ['name', 'emp_code'] },
      ],
      raw: true,
    });

    const result = balances.map(balance => ({
      employeeId: balance.employee_id,
      employeeName: balance['User.name'],
      empCode: balance['User.emp_code'],
      leaveType: balance['LeaveType.name'],
      remainingDays: balance.remaining_days,
    }));

    res.json(result);
  } catch (error) {
    console.error('Leave balance summary error:', error);
    res.status(400).json({ message: error.message });
  }
};

// GET /api/analytics/leave/utilization
exports.leaveUtilization = async (req, res) => {
  try {
    const { startDate, endDate, unitCode } = req.query;

    if (!startDate || !endDate) {
      return res.status(400).json({ message: 'startDate and endDate are required' });
    }

    const { start, end } = validateDateRange(startDate, endDate);
    const unitFilter = unitCode ? getUnitFilter(req, unitCode) : {};

    const users = await User.findAll({
      where: { role: 'employee', status: true, ...unitFilter },
      attributes: ['id'],
    });

    const userIds = users.map(u => u.id);

    if (userIds.length === 0) {
      return res.json({ utilizationRate: 0 });
    }

    // Get total allocated leaves
    const policies = await LeavePolicy.findAll({
      where: unitCode ? { unit_code: unitCode } : {},
      include: [{ model: LeaveType, attributes: ['name'] }],
      raw: true,
    });

    const totalAllocated = policies.reduce((sum, policy) => sum + (policy.annual_limit || 0), 0);

    // Get used leaves
    const usedLeaves = await EmployeeLeave.findAll({
      where: {
        employee_id: { [Op.in]: userIds },
        from_date: { [Op.between]: [startDate, endDate] },
        status: 'approved',
      },
    });

    const totalUsed = usedLeaves.reduce((sum, leave) => {
      const from = new Date(leave.from_date);
      const to = new Date(leave.to_date);
      const days = Math.ceil((to - from) / (1000 * 60 * 60 * 24)) + 1;
      return sum + days;
    }, 0);

    const utilizationRate = totalAllocated > 0 ? ((totalUsed / totalAllocated) * 100).toFixed(2) : 0;

    res.json({
      utilizationRate: parseFloat(utilizationRate),
      metrics: { totalAllocated, totalUsed },
    });
  } catch (error) {
    console.error('Leave utilization error:', error);
    res.status(400).json({ message: error.message });
  }
};

// ==================== PAYROLL ANALYTICS ====================

// GET /api/analytics/payroll/trends
exports.payrollTrends = async (req, res) => {
  try {
    const { startDate, endDate, unitCode } = req.query;

    if (!startDate || !endDate) {
      return res.status(400).json({ message: 'startDate and endDate are required' });
    }

    const { start, end } = validateDateRange(startDate, endDate);
    const unitFilter = unitCode ? getUnitFilter(req, unitCode) : {};

    const users = await User.findAll({
      where: { role: 'employee', status: true, ...unitFilter },
      attributes: ['id'],
    });

    const userIds = users.map(u => u.id);

    if (userIds.length === 0) {
      return res.json([]);
    }

    const payrolls = await Payroll.findAll({
      where: {
        employee_id: { [Op.in]: userIds },
      },
      attributes: ['month', 'year', 'gross_salary', 'deductions', 'tax', 'net_salary'],
      raw: true,
    });

    const trends = {};
    payrolls.forEach(payroll => {
      const yearMonth = `${payroll.year}-${String(payroll.month).padStart(2, '0')}`;
      if (!trends[yearMonth]) {
        trends[yearMonth] = { grossSalary: 0, deductions: 0, tax: 0, netSalary: 0, count: 0 };
      }
      trends[yearMonth].grossSalary += parseFloat(payroll.gross_salary);
      trends[yearMonth].deductions += parseFloat(payroll.deductions);
      trends[yearMonth].tax += parseFloat(payroll.tax);
      trends[yearMonth].netSalary += parseFloat(payroll.net_salary);
      trends[yearMonth].count++;
    });

    const result = Object.keys(trends)
      .sort()
      .map(yearMonth => ({
        month: yearMonth,
        grossSalary: parseFloat(trends[yearMonth].grossSalary.toFixed(2)),
        deductions: parseFloat(trends[yearMonth].deductions.toFixed(2)),
        tax: parseFloat(trends[yearMonth].tax.toFixed(2)),
        netSalary: parseFloat(trends[yearMonth].netSalary.toFixed(2)),
        avgGrossSalary: parseFloat((trends[yearMonth].grossSalary / trends[yearMonth].count).toFixed(2)),
      }));

    res.json(result);
  } catch (error) {
    console.error('Payroll trends error:', error);
    res.status(400).json({ message: error.message });
  }
};

// GET /api/analytics/payroll/components
exports.payrollComponents = async (req, res) => {
  try {
    const { startDate, endDate, unitCode } = req.query;

    if (!startDate || !endDate) {
      return res.status(400).json({ message: 'startDate and endDate are required' });
    }

    const { start, end } = validateDateRange(startDate, endDate);
    const unitFilter = unitCode ? getUnitFilter(req, unitCode) : {};

    const users = await User.findAll({
      where: { role: 'employee', status: true, ...unitFilter },
      attributes: ['id'],
    });

    const userIds = users.map(u => u.id);

    if (userIds.length === 0) {
      return res.json({});
    }

    const salaries = await EmployeeSalary.findAll({
      where: {
        employee_id: { [Op.in]: userIds },
      },
      raw: true,
    });

    const components = {
      basic: 0,
      hra: 0,
      allowances: 0,
      bonus: 0,
      pf_deduction: 0,
      tax: 0,
      other_deductions: 0,
    };

    salaries.forEach(salary => {
      components.basic += parseFloat(salary.basic || 0);
      components.hra += parseFloat(salary.hra || 0);
      components.allowances += parseFloat(salary.allowances || 0);
      components.bonus += parseFloat(salary.bonus || 0);
      components.pf_deduction += parseFloat(salary.pf_deduction || 0);
      components.tax += parseFloat(salary.tax || 0);
      components.other_deductions += parseFloat(salary.other_deductions || 0);
    });

    const result = [
      { name: 'Basic', value: parseFloat(components.basic.toFixed(2)) },
      { name: 'HRA', value: parseFloat(components.hra.toFixed(2)) },
      { name: 'Allowances', value: parseFloat(components.allowances.toFixed(2)) },
      { name: 'Bonus', value: parseFloat(components.bonus.toFixed(2)) },
      { name: 'PF Deduction', value: parseFloat(components.pf_deduction.toFixed(2)) },
      { name: 'Tax', value: parseFloat(components.tax.toFixed(2)) },
      { name: 'Other Deductions', value: parseFloat(components.other_deductions.toFixed(2)) },
    ];

    res.json(result);
  } catch (error) {
    console.error('Payroll components error:', error);
    res.status(400).json({ message: error.message });
  }
};

// GET /api/analytics/payroll/budget
exports.payrollBudget = async (req, res) => {
  try {
    const { startDate, endDate, unitCode } = req.query;

    if (!startDate || !endDate) {
      return res.status(400).json({ message: 'startDate and endDate are required' });
    }

    const { start, end } = validateDateRange(startDate, endDate);
    const unitFilter = unitCode ? getUnitFilter(req, unitCode) : {};

    const units = await Unit.findAll({
      attributes: ['code', 'name'],
      raw: true,
    });

    const budgetByUnit = {};
    for (const unit of units) {
      const users = await User.findAll({
        where: {
          role: 'employee',
          status: true,
          unit_code: unit.code,
          ...unitFilter,
        },
        attributes: ['id'],
        raw: true,
      });

      const userIds = users.map(u => u.id);

      if (userIds.length === 0) {
        budgetByUnit[unit.code] = { unit: unit.code, unitName: unit.name, totalExpense: 0 };
        continue;
      }

      const payrolls = await Payroll.findAll({
        where: {
          employee_id: { [Op.in]: userIds },
        },
        attributes: ['gross_salary'],
        raw: true,
      });

      const totalExpense = payrolls.reduce((sum, pr) => sum + parseFloat(pr.gross_salary || 0), 0);

      budgetByUnit[unit.code] = {
        unit: unit.code,
        unitName: unit.name,
        totalExpense: parseFloat(totalExpense.toFixed(2)),
      };
    }

    const result = Object.values(budgetByUnit).sort((a, b) => b.totalExpense - a.totalExpense);
    res.json(result);
  } catch (error) {
    console.error('Payroll budget error:', error);
    res.status(400).json({ message: error.message });
  }
};

// GET /api/analytics/payroll/summary
exports.payrollSummary = async (req, res) => {
  try {
    const { unitCode } = req.query;
    const unitFilter = unitCode ? getUnitFilter(req, unitCode) : {};

    const users = await User.findAll({
      where: { role: 'employee', status: true, ...unitFilter },
      attributes: ['id'],
    });

    const userIds = users.map(u => u.id);

    if (userIds.length === 0) {
      return res.json({ totalGrossSalary: 0, totalDeductions: 0, totalTax: 0, totalNetSalary: 0 });
    }

    const currentDate = new Date();
    const month = currentDate.getMonth() + 1;
    const year = currentDate.getFullYear();

    const payrolls = await Payroll.findAll({
      where: {
        employee_id: { [Op.in]: userIds },
        month,
        year,
      },
      raw: true,
    });

    const summary = payrolls.reduce(
      (acc, payroll) => ({
        totalGrossSalary: acc.totalGrossSalary + parseFloat(payroll.gross_salary || 0),
        totalDeductions: acc.totalDeductions + parseFloat(payroll.deductions || 0),
        totalTax: acc.totalTax + parseFloat(payroll.tax || 0),
        totalNetSalary: acc.totalNetSalary + parseFloat(payroll.net_salary || 0),
      }),
      { totalGrossSalary: 0, totalDeductions: 0, totalTax: 0, totalNetSalary: 0 }
    );

    res.json({
      totalGrossSalary: parseFloat(summary.totalGrossSalary.toFixed(2)),
      totalDeductions: parseFloat(summary.totalDeductions.toFixed(2)),
      totalTax: parseFloat(summary.totalTax.toFixed(2)),
      totalNetSalary: parseFloat(summary.totalNetSalary.toFixed(2)),
    });
  } catch (error) {
    console.error('Payroll summary error:', error);
    res.status(400).json({ message: error.message });
  }
};

// ==================== UNIT/DEPARTMENT PERFORMANCE ====================

// GET /api/analytics/unit/comparison
exports.unitComparison = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    if (!startDate || !endDate) {
      return res.status(400).json({ message: 'startDate and endDate are required' });
    }

    validateDateRange(startDate, endDate);

    // Admin only - can see all units
    if (req.user.role === 'supervisor') {
      return res.status(403).json({ message: 'Supervisors cannot access unit comparison' });
    }

    const units = await Unit.findAll({ attributes: ['code', 'name'], raw: true });

    const result = [];

    for (const unit of units) {
      const users = await User.findAll({
        where: { role: 'employee', status: true, unit_code: unit.code },
        attributes: ['id'],
        raw: true,
      });

      const userIds = users.map(u => u.id);

      // Attendance rate
      const attendanceData = await Attendance.findAll({
        where: {
          user_id: { [Op.in]: userIds },
          date: { [Op.between]: [startDate, endDate] },
        },
        raw: true,
      });

      let attendanceRate = 0;
      if (attendanceData.length > 0) {
        const present = attendanceData.filter(a => a.status === 'Present' || a.status === 'Half-day').length;
        attendanceRate = ((present / attendanceData.length) * 100).toFixed(2);
      }

      // Sick leaves
      const sickLeaves = await EmployeeLeave.findAll({
        where: {
          employee_id: { [Op.in]: userIds },
          from_date: { [Op.between]: [startDate, endDate] },
          status: 'approved',
        },
        include: [{ model: LeaveType, where: { name: 'Sick' }, required: false }],
        raw: true,
      });

      // Total payroll expense
      const payrolls = await Payroll.findAll({
        where: { employee_id: { [Op.in]: userIds } },
        attributes: ['gross_salary'],
        raw: true,
      });

      const totalExpense = payrolls.reduce((sum, p) => sum + parseFloat(p.gross_salary || 0), 0);

      result.push({
        unit: unit.code,
        unitName: unit.name,
        attendanceRate: parseFloat(attendanceRate),
        sickLeaveCount: sickLeaves.length,
        payrollExpense: parseFloat(totalExpense.toFixed(2)),
        employeeCount: userIds.length,
      });
    }

    res.json(result.sort((a, b) => b.attendanceRate - a.attendanceRate));
  } catch (error) {
    console.error('Unit comparison error:', error);
    res.status(400).json({ message: error.message });
  }
};

// GET /api/analytics/unit/performance
exports.unitPerformance = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    if (!startDate || !endDate) {
      return res.status(400).json({ message: 'startDate and endDate are required' });
    }

    validateDateRange(startDate, endDate);

    if (req.user.role === 'supervisor') {
      return res.status(403).json({ message: 'Supervisors cannot access unit performance' });
    }

    const units = await Unit.findAll({ attributes: ['code', 'name'], raw: true });

    const result = [];

    for (const unit of units) {
      const users = await User.findAll({
        where: { role: 'employee', status: true, unit_code: unit.code },
        attributes: ['id'],
        raw: true,
      });

      const userIds = users.map(u => u.id);

      const attendanceData = await Attendance.findAll({
        where: {
          user_id: { [Op.in]: userIds },
          date: { [Op.between]: [startDate, endDate] },
        },
        raw: true,
      });

      let attendanceRate = 0;
      if (attendanceData.length > 0) {
        const present = attendanceData.filter(a => a.status === 'Present').length;
        attendanceRate = ((present / attendanceData.length) * 100).toFixed(2);
      }

      result.push({
        unit: unit.code,
        unitName: unit.name,
        performanceScore: parseFloat(attendanceRate),
        employeeCount: userIds.length,
      });
    }

    res.json(result.sort((a, b) => b.performanceScore - a.performanceScore));
  } catch (error) {
    console.error('Unit performance error:', error);
    res.status(400).json({ message: error.message });
  }
};

// GET /api/analytics/employee/top-performers
exports.topPerformers = async (req, res) => {
  try {
    const { startDate, endDate, metric = 'attendance', unitCode } = req.query;

    if (!startDate || !endDate) {
      return res.status(400).json({ message: 'startDate and endDate are required' });
    }

    validateDateRange(startDate, endDate);
    const unitFilter = unitCode ? getUnitFilter(req, unitCode) : {};

    const users = await User.findAll({
      where: { role: 'employee', status: true, ...unitFilter },
      attributes: ['id', 'name', 'emp_code'],
    });

    const result = [];

    for (const user of users) {
      let score = 0;

      if (metric === 'attendance' || metric === 'punctuality') {
        const attendanceData = await Attendance.findAll({
          where: {
            user_id: user.id,
            date: { [Op.between]: [startDate, endDate] },
          },
          raw: true,
        });

        if (attendanceData.length > 0) {
          if (metric === 'attendance') {
            const present = attendanceData.filter(a => a.status === 'Present').length;
            score = ((present / attendanceData.length) * 100);
          } else {
            const lateCount = attendanceData.filter(a => {
              if (!a.check_in_time) return false;
              const hour = new Date(a.check_in_time).getHours();
              return hour >= 9;
            }).length;
            score = 100 - (lateCount / attendanceData.length * 100);
          }
        }
      } else if (metric === 'leaves') {
        const leaves = await EmployeeLeave.findAll({
          where: {
            employee_id: user.id,
            from_date: { [Op.between]: [startDate, endDate] },
            status: 'approved',
          },
        });
        score = 100 - (leaves.length * 5); // Penalize by 5 points per leave
      }

      result.push({
        employeeId: user.id,
        name: user.name,
        empCode: user.emp_code,
        score: parseFloat(Math.max(0, score).toFixed(2)),
      });
    }

    res.json(result.sort((a, b) => b.score - a.score).slice(0, 10));
  } catch (error) {
    console.error('Top performers error:', error);
    res.status(400).json({ message: error.message });
  }
};

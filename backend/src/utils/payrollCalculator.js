'use strict';

const { Op } = require('sequelize');
const { Attendance, User, EmployeeSalary, Payroll } = require('../models');
const { dateOnly, getApprovedLeavesForRange } = require('./leaveUtils');

const toNumber = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const getWorkingDays = (month, year) => {
  const start = new Date(year, month - 1, 1);
  const end = new Date(year, month, 0);
  let workingDays = 0;

  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    const day = d.getDay();
    if (day !== 0 && day !== 6) {
      workingDays += 1;
    }
  }

  return workingDays;
};

const countOverlapDays = (leave, monthStart, monthEnd) => {
  const leaveStart = new Date(`${dateOnly(leave.from_date)}T00:00:00Z`);
  const leaveEnd = new Date(`${dateOnly(leave.to_date)}T00:00:00Z`);
  const start = leaveStart > monthStart ? leaveStart : monthStart;
  const end = leaveEnd < monthEnd ? leaveEnd : monthEnd;
  if (end < start) return 0;
  return Math.floor((end - start) / 86400000) + 1;
};

const sumDaysFromLeaves = (leaves, paidOnly, monthStart, monthEnd) => {
  return leaves.reduce((total, leave) => {
    const isPaid = !!leave.LeaveType?.is_paid;
    if (paidOnly !== isPaid) return total;
    return total + countOverlapDays(leave, monthStart, monthEnd);
  }, 0);
};

const calculateOvertimeHours = (attendanceRows) => {
  let totalHours = 0;
  for (const row of attendanceRows) {
    if (!row.check_in_time || !row.check_out_time) continue;
    const inTime = new Date(row.check_in_time).getTime();
    const outTime = new Date(row.check_out_time).getTime();
    if (!Number.isFinite(inTime) || !Number.isFinite(outTime) || outTime <= inTime) continue;
    const workedHours = (outTime - inTime) / 36e5;
    if (workedHours > 8) {
      totalHours += workedHours - 8;
    }
  }
  return totalHours;
};

const countLateDays = (attendanceRows, lateStartTime = '09:30') => {
  const [lateHour, lateMinute] = String(lateStartTime)
    .split(':')
    .map((value) => parseInt(value, 10));

  return attendanceRows.filter((row) => {
    if (!row.check_in_time) return false;
    const checkIn = new Date(row.check_in_time);
    const inHour = checkIn.getHours();
    const inMinute = checkIn.getMinutes();
    if (Number.isNaN(inHour) || Number.isNaN(inMinute)) return false;
    if (inHour > lateHour) return true;
    if (inHour < lateHour) return false;
    return inMinute > lateMinute;
  }).length;
};

const countHalfDays = (attendanceRows) => {
  return attendanceRows.filter((row) => row.status === 'Half-day').length;
};

const countPresentDays = (attendanceRows) => {
  return attendanceRows.filter((row) => row.status === 'Present').length;
};

const countAbsentDays = (workingDays, presentDays, halfDays, totalLeaveDays) => {
  const occupiedDays = presentDays + halfDays + totalLeaveDays;
  return Math.max(0, workingDays - occupiedDays);
};

const calculateSalary = async (employeeId, month, year, options = {}) => {
  const salaryRow = await EmployeeSalary.findOne({ where: { employee_id: employeeId } });
  const employee = await User.findByPk(employeeId, { attributes: ['id', 'name', 'email', 'role'] });

  if (!employee) {
    throw new Error('Employee not found');
  }

  if (!salaryRow) {
    throw new Error('Salary structure not configured for this employee');
  }

  const workingDays = getWorkingDays(month, year);
  const start = `${year}-${String(month).padStart(2, '0')}-01`;
  const end = new Date(year, month, 0).toISOString().slice(0, 10);
  const monthStart = new Date(`${start}T00:00:00Z`);
  const monthEnd = new Date(`${end}T00:00:00Z`);

  const attendanceRows = await Attendance.findAll({
    where: {
      user_id: employeeId,
      date: { [Op.between]: [start, end] },
    },
    order: [['date', 'ASC']],
  });

  const approvedLeaves = await getApprovedLeavesForRange({
    employeeIds: [employeeId],
    fromDate: start,
    toDate: end,
  });

  const presentDays = countPresentDays(attendanceRows);
  const halfDays = countHalfDays(attendanceRows);
  const paidLeaveDays = sumDaysFromLeaves(approvedLeaves, true, monthStart, monthEnd);
  const unpaidLeaveDays = sumDaysFromLeaves(approvedLeaves, false, monthStart, monthEnd);
  const totalLeaveDays = paidLeaveDays + unpaidLeaveDays;
  const absentDays = countAbsentDays(workingDays, presentDays, halfDays, totalLeaveDays);

  const basePay = toNumber(salaryRow.basic) + toNumber(salaryRow.hra) + toNumber(salaryRow.allowances);
  const perDaySalary = workingDays > 0 ? basePay / workingDays : 0;
  const perHourSalary = perDaySalary / 8;

  const overtimeHours = calculateOvertimeHours(attendanceRows);
  const overtimeRateMultiplier = toNumber(options.overtime_rate_multiplier || process.env.OVERTIME_RATE_MULTIPLIER || 1);
  const overtimePay = overtimeHours * perHourSalary * overtimeRateMultiplier;

  const bonus = toNumber(salaryRow.bonus);
  const latePenaltyPerDay = toNumber(options.late_penalty_per_day || process.env.LATE_PENALTY_PER_DAY || 0);
  const lateDays = countLateDays(attendanceRows, options.late_start_time || process.env.LATE_START_TIME || '09:30');
  const latePenalty = lateDays * latePenaltyPerDay;
  const halfDayDeduction = halfDays * (perDaySalary / 2);
  const absentDeduction = absentDays * perDaySalary;
  const unpaidLeaveDeduction = unpaidLeaveDays * perDaySalary;
  const pfDeduction = toNumber(salaryRow.pf_deduction);
  const otherDeductions = toNumber(salaryRow.other_deductions);

  const grossSalary = basePay + bonus + overtimePay;
  const deductions = absentDeduction + unpaidLeaveDeduction + halfDayDeduction + latePenalty + pfDeduction + otherDeductions;
  const taxableAmount = Math.max(0, grossSalary - deductions);
  const taxPercent = toNumber(salaryRow.tax_percent);
  const taxAmount = taxableAmount * (taxPercent / 100);
  const netSalary = Math.max(0, taxableAmount - taxAmount);

  return {
    employee: {
      id: employee.id,
      name: employee.name,
      email: employee.email,
      role: employee.role,
    },
    month,
    year,
    workingDays,
    presentDays,
    halfDays,
    absentDays,
    paidLeaveDays,
    unpaidLeaveDays,
    lateDays,
    overtimeHours,
    overtimePay,
    perDaySalary,
    basePay,
    bonus,
    latePenalty,
    pfDeduction,
    otherDeductions,
    grossSalary,
    deductions,
    taxAmount,
    netSalary,
  };
};

const upsertPayroll = async (employeeId, month, year, payload) => {
  const [record] = await Payroll.findOrCreate({
    where: { employee_id: employeeId, month, year },
    defaults: {
      employee_id: employeeId,
      month,
      year,
      gross_salary: payload.grossSalary,
      deductions: payload.deductions,
      tax: payload.taxAmount,
      net_salary: payload.netSalary,
    },
  });

  record.gross_salary = payload.grossSalary;
  record.deductions = payload.deductions;
  record.tax = payload.taxAmount;
  record.net_salary = payload.netSalary;
  await record.save();

  return record;
};

module.exports = {
  calculateSalary,
  upsertPayroll,
  getWorkingDays,
};

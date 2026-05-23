'use strict';

const path = require('path');
const fs = require('fs');
const { User, Payroll, Payslip } = require('../models');
const { calculateSalary, upsertPayroll } = require('../utils/payrollCalculator');
const { createSimplePdf } = require('../utils/pdfGenerator');
const { sendEmail } = require('../utils/emailSender');

const storageRoot = path.resolve(__dirname, '..', '..', 'storage', 'payslips');

const parseMonthYear = (req) => {
  const month = Number(req.query.month || req.body.month);
  const year = Number(req.query.year || req.body.year);
  if (!month || !year) return null;
  return { month, year };
};

const formatCurrency = (value) => Number(value || 0).toFixed(2);

const buildPayslipLines = (payload, payrollRecord) => [
  `Employee ID: ${payload.employee.id}`,
  `Employee Name: ${payload.employee.name}`,
  `Employee Email: ${payload.employee.email}`,
  `Month: ${payload.month}/${payload.year}`,
  `Working Days: ${payload.workingDays}`,
  `Present Days: ${payload.presentDays}`,
  `Half Days: ${payload.halfDays}`,
  `Absent Days: ${payload.absentDays}`,
  `Paid Leave Days: ${payload.paidLeaveDays}`,
  `Unpaid Leave Days: ${payload.unpaidLeaveDays}`,
  `Late Days: ${payload.lateDays}`,
  `Overtime Hours: ${payload.overtimeHours.toFixed(2)}`,
  `Base Pay: ${formatCurrency(payload.basePay)}`,
  `Bonus: ${formatCurrency(payload.bonus)}`,
  `Overtime Pay: ${formatCurrency(payload.overtimePay)}`,
  `PF Deduction: ${formatCurrency(payload.pfDeduction)}`,
  `Other Deductions: ${formatCurrency(payload.otherDeductions)}`,
  `Gross Salary: ${formatCurrency(payrollRecord.gross_salary)}`,
  `Total Deductions: ${formatCurrency(payrollRecord.deductions)}`,
  `Tax: ${formatCurrency(payrollRecord.tax)}`,
  `Net Salary: ${formatCurrency(payrollRecord.net_salary)}`,
];

const getOrCreatePayslip = async ({ employeeId, month, year, forceRegenerate = false }) => {
  const employee = await User.findByPk(employeeId, { attributes: ['id', 'name', 'email', 'role'] });
  if (!employee) {
    throw new Error('Employee not found');
  }

  const payrollPayload = await calculateSalary(employeeId, month, year);
  const payrollRecord = await upsertPayroll(employeeId, month, year, payrollPayload);

  const existing = forceRegenerate
    ? null
    : await Payslip.findOne({
        where: { employee_id: employeeId, month, year },
      });

  const filename = `payslip_${employeeId}_${year}_${String(month).padStart(2, '0')}.pdf`;
  const filePath = path.join(storageRoot, filename);
  const fileUrl = `/payslips/${filename}`;

  const title = `Payslip for ${employee.name} - ${month}/${year}`;
  const lines = buildPayslipLines(payrollPayload, payrollRecord);

  await createSimplePdf({
    title,
    lines,
    outputPath: filePath,
  });

  const [record] = await Payslip.findOrCreate({
    where: { employee_id: employeeId, month, year },
    defaults: {
      employee_id: employeeId,
      month,
      year,
      file_url: fileUrl,
    },
  });

  record.file_url = fileUrl;
  await record.save();

  return {
    employee,
    payroll: payrollRecord,
    payload: payrollPayload,
    payslip: record,
    filePath,
    fileUrl,
    lines,
  };
};

exports.getPayslip = async (req, res) => {
  try {
    const employeeId = req.params.employeeId;
    const monthYear = parseMonthYear(req) || {
      month: new Date().getMonth() + 1,
      year: new Date().getFullYear(),
    };

    const result = await getOrCreatePayslip({
      employeeId,
      month: monthYear.month,
      year: monthYear.year,
    });

    return res.json({
      employee: result.employee,
      payslip: result.payslip,
      file_url: result.fileUrl,
      payroll: result.payroll,
      summary: result.payload,
    });
  } catch (error) {
    console.error('getPayslip error:', error);
    if (error.message === 'Employee not found') {
      return res.status(404).json({ message: error.message });
    }
    return res.status(500).json({ message: 'Server error' });
  }
};

exports.sendPayslip = async (req, res) => {
  try {
    const employeeId = req.body.employee_id || req.query.employee_id;
    const monthYear = parseMonthYear(req);
    const to = req.body.email || req.query.email;

    if (!employeeId || !monthYear || !to) {
      return res.status(400).json({ message: 'employee_id, month, year, and email are required.' });
    }

    const result = await getOrCreatePayslip({
      employeeId,
      month: monthYear.month,
      year: monthYear.year,
    });

    await sendEmail({
      to,
      subject: `Payslip for ${result.employee.name} - ${monthYear.month}/${monthYear.year}`,
      text: `Please find attached the payslip for ${result.employee.name} for ${monthYear.month}/${monthYear.year}.`,
      attachmentName: path.basename(result.filePath),
      attachmentPath: result.filePath,
    });

    return res.json({
      message: 'Payslip generated and sent successfully.',
      file_url: result.fileUrl,
      employee: result.employee,
    });
  } catch (error) {
    console.error('sendPayslip error:', error);
    if (error.message === 'Employee not found') {
      return res.status(404).json({ message: error.message });
    }
    if (error.message === 'SMTP is not configured') {
      return res.status(400).json({ message: error.message });
    }
    return res.status(500).json({ message: 'Server error' });
  }
};

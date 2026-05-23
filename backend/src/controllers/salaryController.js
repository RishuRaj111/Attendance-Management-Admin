'use strict';

const { EmployeeSalary, User } = require('../models');
const { UniqueConstraintError } = require('sequelize');
const { ensureHrmsTables } = require('../utils/leaveUtils');

const toNumber = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const defaultSalaryPayload = (employeeId) => ({
  employee_id: employeeId,
  basic: 0,
  hra: 0,
  allowances: 0,
  bonus: 0,
  tax_percent: 0,
  pf_deduction: 0,
  other_deductions: 0,
});

const serializeSalary = (salary) => {
  if (!salary) return null;
  return {
    id: salary.id,
    employee_id: salary.employee_id,
    basic: salary.basic,
    hra: salary.hra,
    allowances: salary.allowances,
    bonus: salary.bonus,
    tax_percent: salary.tax_percent,
    pf_deduction: salary.pf_deduction,
    other_deductions: salary.other_deductions,
    createdAt: salary.createdAt,
    updatedAt: salary.updatedAt,
  };
};

const ensureSalaryRow = async (employeeId) => {
  const existing = await EmployeeSalary.findOne({ where: { employee_id: employeeId } });
  if (existing) {
    return existing;
  }

  try {
    return await EmployeeSalary.create(defaultSalaryPayload(employeeId));
  } catch (error) {
    if (error instanceof UniqueConstraintError) {
      const salary = await EmployeeSalary.findOne({ where: { employee_id: employeeId } });
      if (salary) {
        return salary;
      }
    }

    throw error;
  }
};

exports.getSalary = async (req, res) => {
  try {
    const { employeeId } = req.params;
    await ensureHrmsTables();
    const employee = await User.findByPk(employeeId, { attributes: ['id', 'name', 'email', 'role'] });
    if (!employee) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    const salary = await ensureSalaryRow(employeeId);

    return res.json({
      employee,
      salary: serializeSalary(salary),
    });
  } catch (error) {
    console.error('getSalary error:', error);
    return res.status(500).json({ message: 'Server error' });
  }
};

exports.updateSalary = async (req, res) => {
  try {
    const { employeeId } = req.params;
    await ensureHrmsTables();
    const employee = await User.findByPk(employeeId, { attributes: ['id', 'name', 'email', 'role'] });
    if (!employee) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    const salary = await ensureSalaryRow(employeeId);

    const fields = ['basic', 'hra', 'allowances', 'bonus', 'tax_percent', 'pf_deduction', 'other_deductions'];
    fields.forEach((field) => {
      if (req.body[field] !== undefined) {
        salary[field] = toNumber(req.body[field]);
      }
    });

    await salary.save();

    return res.json({
      message: 'Salary structure updated successfully',
      employee,
      salary: serializeSalary(salary),
    });
  } catch (error) {
    console.error('updateSalary error:', error);
    return res.status(500).json({ message: 'Server error' });
  }
};

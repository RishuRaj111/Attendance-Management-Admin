'use strict';

const { sequelize, User, LeaveType, LeavePolicy, LeaveCredit } = require('../models');
const {
  ensureLeaveTypeCatalog,
  syncEmployeeLeaveBalances,
  getEmployeeLeaveBreakdown,
} = require('../utils/leaveUtils');

exports.getPolicies = async (req, res) => {
  try {
    const { unit_code } = req.query;
    await ensureLeaveTypeCatalog();

    const leaveTypes = await LeaveType.findAll({ order: [['id', 'ASC']] });
    const policies = unit_code ? await LeavePolicy.findAll({
      where: { unit_code },
      order: [['leave_type_id', 'ASC']],
    }) : [];

    return res.json({ unit_code: unit_code || null, leaveTypes, policies });
  } catch (error) {
    console.error('getPolicies error:', error);
    return res.status(500).json({ message: 'Server error' });
  }
};

exports.savePolicies = async (req, res) => {
  const transaction = await sequelize.transaction();
  try {
    const { unit_code, policies } = req.body;

    if (!unit_code || !Array.isArray(policies)) {
      await transaction.rollback();
      return res.status(400).json({ message: 'unit_code and policies are required.' });
    }

    await ensureLeaveTypeCatalog(transaction);
    const leaveTypes = await LeaveType.findAll({ transaction });
    const validTypeIds = new Set(leaveTypes.map((type) => Number(type.id)));

    for (const policy of policies) {
      const leaveTypeId = Number(policy.leave_type_id);
      const annualLimit = Number(policy.annual_limit);

      if (!validTypeIds.has(leaveTypeId)) {
        await transaction.rollback();
        return res.status(400).json({ message: `Invalid leave_type_id: ${policy.leave_type_id}` });
      }

      if (!Number.isFinite(annualLimit) || annualLimit < 0) {
        await transaction.rollback();
        return res.status(400).json({ message: 'annual_limit must be a non-negative number.' });
      }

      const [row] = await LeavePolicy.findOrCreate({
        where: { unit_code, leave_type_id: leaveTypeId },
        defaults: {
          unit_code,
          leave_type_id: leaveTypeId,
          annual_limit: annualLimit,
        },
        transaction,
      });

      row.annual_limit = annualLimit;
      await row.save({ transaction });
    }

    await transaction.commit();

    const employees = await User.findAll({
      where: { unit_code, role: 'employee' },
      attributes: ['id'],
    });

    for (const employee of employees) {
      await syncEmployeeLeaveBalances(employee.id);
    }

    return res.json({
      message: 'Leave policies updated successfully.',
      unit_code,
    });
  } catch (error) {
    await transaction.rollback();
    console.error('savePolicies error:', error);
    return res.status(500).json({ message: 'Server error' });
  }
};

exports.addLeaveCredit = async (req, res) => {
  try {
    const { employee_id, leave_type_id, days, reason } = req.body;

    if (!employee_id || !leave_type_id || days === undefined || !reason) {
      return res.status(400).json({
        message: 'employee_id, leave_type_id, days, and reason are required.',
      });
    }

    const employee = await User.findByPk(employee_id);
    if (!employee) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    await ensureLeaveTypeCatalog();

    const creditDays = Number(days);
    if (!Number.isFinite(creditDays) || creditDays <= 0) {
      return res.status(400).json({ message: 'days must be a positive number.' });
    }

    const leaveType = await LeaveType.findByPk(leave_type_id);
    if (!leaveType) {
      return res.status(404).json({ message: 'Leave type not found' });
    }

    const credit = await LeaveCredit.create({
      employee_id: employee.id,
      leave_type_id: leaveType.id,
      days: creditDays,
      reason,
      added_by: req.user?.id || null,
    });

    await syncEmployeeLeaveBalances(employee.id);

    return res.status(201).json({
      message: 'Leave credit added successfully.',
      credit,
    });
  } catch (error) {
    console.error('addLeaveCredit error:', error);
    return res.status(500).json({ message: 'Server error' });
  }
};

exports.getBreakdown = async (req, res) => {
  try {
    const employeeId = req.query.employee_id;
    if (!employeeId) {
      return res.status(400).json({ message: 'employee_id is required.' });
    }

    await syncEmployeeLeaveBalances(employeeId);
    const snapshot = await getEmployeeLeaveBreakdown(employeeId);
    if (!snapshot) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    return res.json(snapshot);
  } catch (error) {
    console.error('getBreakdown error:', error);
    return res.status(500).json({ message: 'Server error' });
  }
};

'use strict';

const { sequelize, User, LeaveType, EmployeeLeave, LeaveBalance } = require('../models');
const { Transaction } = require('sequelize');
const {
  ensureLeaveTypeCatalog,
  ensureLeaveBalancesForEmployee,
  syncEmployeeLeaveBalances,
  dayCountInclusive,
  dateOnly,
} = require('../utils/leaveUtils');

const normalizeTargetEmployee = async (req, res) => {
  const { employee_id } = req.body;
  const targetEmployeeId = employee_id || req.user.id;

  if (req.user.role === 'employee' && Number(targetEmployeeId) !== Number(req.user.id)) {
    res.status(403).json({ message: 'Employees can only apply leave for themselves.' });
    return null;
  }

  const targetEmployee = await User.findByPk(targetEmployeeId);
  if (!targetEmployee) {
    res.status(404).json({ message: 'Employee not found' });
    return null;
  }

  if (req.user.role === 'supervisor' && !req.user.units?.includes(targetEmployee.unit_code)) {
    res.status(403).json({ message: 'Access denied. You are not assigned to this employee unit.' });
    return null;
  }

  return targetEmployee;
};

const ensureSufficientBalance = async (employeeId, leaveTypeId, days, transaction) => {
  const balance = await LeaveBalance.findOne({
    where: {
      employee_id: employeeId,
      leave_type_id: leaveTypeId,
    },
    transaction,
  });

  if (!balance) {
    return null;
  }

  if (balance.remaining_days < days) {
    throw new Error('Insufficient leave balance');
  }

  return balance;
};

exports.applyLeave = async (req, res) => {
  const transaction = await sequelize.transaction();
  try {
    const { leave_type_id, from_date, to_date, reason } = req.body;

    if (!leave_type_id || !from_date || !to_date || !reason) {
      await transaction.rollback();
      return res.status(400).json({ message: 'leave_type_id, from_date, to_date, and reason are required.' });
    }

    if (dateOnly(from_date) > dateOnly(to_date)) {
      await transaction.rollback();
      return res.status(400).json({ message: 'from_date must be on or before to_date.' });
    }

    const targetEmployee = await normalizeTargetEmployee(req, res);
    if (!targetEmployee) {
      await transaction.rollback();
      return;
    }

    await ensureLeaveTypeCatalog(transaction);

    const leaveType = await LeaveType.findByPk(leave_type_id, { transaction });
    if (!leaveType) {
      await transaction.rollback();
      return res.status(404).json({ message: 'Leave type not found' });
    }

    await ensureLeaveBalancesForEmployee(targetEmployee.id, transaction);
    const daysRequested = dayCountInclusive(from_date, to_date);
    await ensureSufficientBalance(targetEmployee.id, leaveType.id, daysRequested, transaction);

    const appliedBy = req.user.role;
    const autoApproved = req.user.role === 'supervisor';
    const status = autoApproved ? 'approved' : 'pending';

    const leave = await EmployeeLeave.create(
      {
        employee_id: targetEmployee.id,
        leave_type_id: leaveType.id,
        from_date: dateOnly(from_date),
        to_date: dateOnly(to_date),
        status,
        applied_by: appliedBy,
        approved_by: autoApproved ? req.user.id : null,
        reason,
      },
      { transaction }
    );

    if (autoApproved) {
      await syncEmployeeLeaveBalances(targetEmployee.id, transaction);
    }

    await transaction.commit();

    return res.status(201).json({
      message: autoApproved ? 'Leave applied and auto-approved.' : 'Leave applied successfully.',
      leave,
    });
  } catch (error) {
    await transaction.rollback();
    if (error.message === 'Insufficient leave balance') {
      return res.status(400).json({ message: 'Insufficient leave balance.' });
    }
    console.error('applyLeave error:', error);
    return res.status(500).json({ message: 'Server error' });
  }
};

exports.getMyLeaves = async (req, res) => {
  try {
    const employeeId = req.query.employee_id || req.user.id;

    if (req.user.role === 'employee' && Number(employeeId) !== Number(req.user.id)) {
      return res.status(403).json({ message: 'Employees can only view their own leave records.' });
    }

    await ensureLeaveTypeCatalog();
    if (req.user.role === 'supervisor') {
      const employee = await User.findByPk(employeeId);
      if (!employee || !req.user.units?.includes(employee.unit_code)) {
        return res.status(403).json({ message: 'Access denied. You are not assigned to this employee unit.' });
      }
    }

    const leaves = await EmployeeLeave.findAll({
      where: { employee_id: employeeId },
      include: [
        { model: LeaveType },
        { model: User, as: 'approver', attributes: ['id', 'name', 'email', 'role'], required: false },
        { model: User, as: 'employee', attributes: ['id', 'name', 'email', 'role'], required: false },
      ],
      order: [['createdAt', 'DESC']],
    });

    return res.json({ leaves });
  } catch (error) {
    console.error('getMyLeaves error:', error);
    return res.status(500).json({ message: 'Server error' });
  }
};

exports.approveLeave = async (req, res) => {
  const transaction = await sequelize.transaction();
  try {
    const { leave_id, status, approved_by } = req.body;

    if (!leave_id || !status) {
      await transaction.rollback();
      return res.status(400).json({ message: 'leave_id and status are required.' });
    }

    if (!['approved', 'rejected'].includes(status)) {
      await transaction.rollback();
      return res.status(400).json({ message: 'status must be approved or rejected.' });
    }

    await ensureLeaveTypeCatalog(transaction);

    const leave = await EmployeeLeave.findByPk(leave_id, {
      include: [{ model: LeaveType }],
      transaction,
      lock: Transaction.LOCK.UPDATE,
    });

    if (!leave) {
      await transaction.rollback();
      return res.status(404).json({ message: 'Leave request not found' });
    }

    if (req.user.role === 'supervisor') {
      const employee = await User.findByPk(leave.employee_id, { transaction });
      if (!employee || !req.user.units?.includes(employee.unit_code)) {
        await transaction.rollback();
        return res.status(403).json({ message: 'Access denied. You are not assigned to this employee unit.' });
      }
    }

    const previousStatus = leave.status;
    if (previousStatus === status) {
      await transaction.commit();
      return res.json({ message: 'Leave already in the requested status.', leave });
    }

    leave.status = status;
    leave.approved_by = approved_by || (status === 'approved' ? req.user.id : null);
    await leave.save({ transaction });

    await syncEmployeeLeaveBalances(leave.employee_id, transaction);

    await transaction.commit();
    return res.json({ message: 'Leave updated successfully.', leave });
  } catch (error) {
    await transaction.rollback();
    if (error.message === 'Insufficient leave balance') {
      return res.status(400).json({ message: 'Insufficient leave balance.' });
    }
    console.error('approveLeave error:', error);
    return res.status(500).json({ message: 'Server error' });
  }
};

exports.getLeaveBalance = async (req, res) => {
  try {
    const employeeId = req.query.employee_id || req.user.id;

    if (req.user.role === 'employee' && Number(employeeId) !== Number(req.user.id)) {
      return res.status(403).json({ message: 'Employees can only view their own leave balance.' });
    }

    await ensureLeaveTypeCatalog();
    if (req.user.role === 'supervisor') {
      const employee = await User.findByPk(employeeId);
      if (!employee || !req.user.units?.includes(employee.unit_code)) {
        return res.status(403).json({ message: 'Access denied. You are not assigned to this employee unit.' });
      }
    }

    await syncEmployeeLeaveBalances(employeeId);

    const balances = await LeaveBalance.findAll({
      where: { employee_id: employeeId },
      include: [{ model: LeaveType }],
      order: [['leave_type_id', 'ASC']],
    });

    return res.json({ employee_id: employeeId, balances });
  } catch (error) {
    console.error('getLeaveBalance error:', error);
    return res.status(500).json({ message: 'Server error' });
  }
};

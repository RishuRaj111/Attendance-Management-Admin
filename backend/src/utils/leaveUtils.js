'use strict';

const { Op, DataTypes } = require('sequelize');
const {
  sequelize,
  User,
  LeaveType,
  LeavePolicy,
  LeaveCredit,
  LeaveBalance,
  EmployeeLeave,
  EmployeeSalary,
  Payroll,
  Payslip,
} = require('../models');

const DEFAULT_LEAVE_TYPES = [
  { name: 'CL', is_paid: true, annual_limit: 6 },
  { name: 'SL', is_paid: true, annual_limit: 6 },
  { name: 'PL', is_paid: true, annual_limit: 18 },
];

const dateOnly = (value) => {
  if (!value) return null;
  if (value instanceof Date) {
    return value.toISOString().slice(0, 10);
  }
  return String(value).slice(0, 10);
};

const dayCountInclusive = (fromDate, toDate) => {
  const start = new Date(`${dateOnly(fromDate)}T00:00:00Z`);
  const end = new Date(`${dateOnly(toDate)}T00:00:00Z`);
  const diff = end.getTime() - start.getTime();
  return Math.floor(diff / 86400000) + 1;
};

const monthsCompletedSince = (joinDate, asOf = new Date()) => {
  if (!joinDate) return 0;

  const start = new Date(`${dateOnly(joinDate)}T00:00:00Z`);
  const end = new Date(`${dateOnly(asOf)}T00:00:00Z`);

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) {
    return 0;
  }

  let months =
    (end.getUTCFullYear() - start.getUTCFullYear()) * 12 +
    (end.getUTCMonth() - start.getUTCMonth());

  if (end.getUTCDate() < start.getUTCDate()) {
    months -= 1;
  }

  return Math.max(0, months);
};

const decimal = (value) => Number(Number(value).toFixed(2));

const getEmployeeJoinDate = (employee) => {
  if (!employee) return null;
  return employee.join_date || employee.createdAt || new Date();
};

const ensureHrmsTables = async () => {
  await LeaveType.sync();
  await LeavePolicy.sync();
  await LeaveCredit.sync();
  await EmployeeSalary.sync();
  await Payroll.sync();
  await Payslip.sync();
  await LeaveBalance.sync();
  await EmployeeLeave.sync();

  const queryInterface = sequelize.getQueryInterface();
  const usersTable = await queryInterface.describeTable('Users').catch(() => ({}));
  const leaveBalancesTable = await queryInterface.describeTable('leave_balances').catch(() => ({}));

  if (!usersTable.join_date) {
    await queryInterface.addColumn('Users', 'join_date', {
      type: DataTypes.DATEONLY,
      allowNull: true,
    });
  }

  if (leaveBalancesTable.remaining_days && !String(leaveBalancesTable.remaining_days.type).includes('DECIMAL')) {
    await queryInterface.changeColumn('leave_balances', 'remaining_days', {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 0,
    });
  }

  await sequelize.query(
    'UPDATE "Users" SET "join_date" = COALESCE("join_date", "createdAt"::date) WHERE "join_date" IS NULL'
  );
};

const getPolicyAnnualLimit = (leaveType, policy) => {
  const annualLimit = policy ? Number(policy.annual_limit) : Number(leaveType.annual_limit);
  return Number.isFinite(annualLimit) ? annualLimit : 0;
};

const getEmployeeLeavePolicyMap = async (employeeOrUnit, transaction = null) => {
  const unitCode = typeof employeeOrUnit === 'string'
    ? employeeOrUnit
    : employeeOrUnit?.unit_code;

  if (!unitCode) {
    return new Map();
  }

  const policies = await LeavePolicy.findAll({
    where: { unit_code: unitCode },
    transaction,
  });

  return new Map(policies.map((policy) => [Number(policy.leave_type_id), policy]));
};

const ensureLeaveTypeCatalog = async (transaction = null) => {
  await ensureHrmsTables();

  for (const type of DEFAULT_LEAVE_TYPES) {
    const [row, created] = await LeaveType.findOrCreate({
      where: { name: type.name },
      defaults: type,
      transaction,
    });

    if (!created && (
      Number(row.annual_limit) !== Number(type.annual_limit) ||
      Boolean(row.is_paid) !== Boolean(type.is_paid)
    )) {
      await row.update(type, { transaction });
    }
  }

  return LeaveType.findAll({ transaction });
};

const ensureLeaveBalancesForEmployee = async (employeeId, transaction = null) => {
  return syncEmployeeLeaveBalances(employeeId, transaction);
};

const syncEmployeeLeaveBalances = async (employeeId, transaction = null) => {
  await ensureLeaveTypeCatalog(transaction);

  const employee = await User.findByPk(employeeId, { transaction });
  if (!employee) {
    return [];
  }

  const joinDate = getEmployeeJoinDate(employee);
  const serviceMonths = monthsCompletedSince(joinDate);
  const policyMap = await getEmployeeLeavePolicyMap(employee, transaction);

  const leaveTypes = await LeaveType.findAll({ transaction, order: [['id', 'ASC']] });
  const approvedLeaves = await EmployeeLeave.findAll({
    where: {
      employee_id: employeeId,
      status: 'approved',
    },
    transaction,
  });
  const credits = await LeaveCredit.findAll({
    where: { employee_id: employeeId },
    transaction,
  });

  const usedByType = approvedLeaves.reduce((acc, leave) => {
    const days = dayCountInclusive(leave.from_date, leave.to_date);
    acc[leave.leave_type_id] = (acc[leave.leave_type_id] || 0) + days;
    return acc;
  }, {});

  const creditedByType = credits.reduce((acc, credit) => {
    const days = Number(credit.days);
    acc[credit.leave_type_id] = (acc[credit.leave_type_id] || 0) + (Number.isFinite(days) ? days : 0);
    return acc;
  }, {});

  for (const leaveType of leaveTypes) {
    const policy = policyMap.get(Number(leaveType.id));
    const annualLimit = getPolicyAnnualLimit(leaveType, policy);
    const monthlyAccrual = annualLimit / 12;
    const earned = Math.min(
      annualLimit,
      serviceMonths * monthlyAccrual
    );
    const used = usedByType[leaveType.id] || 0;
    const credited = creditedByType[leaveType.id] || 0;
    const remainingDays = Math.max(0, decimal(earned + credited - used));

    const [balance] = await LeaveBalance.findOrCreate({
      where: {
        employee_id: employeeId,
        leave_type_id: leaveType.id,
      },
      defaults: {
        employee_id: employeeId,
        leave_type_id: leaveType.id,
        remaining_days: remainingDays,
      },
      transaction,
    });

    if (Number(balance.remaining_days) !== remainingDays) {
      balance.remaining_days = remainingDays;
      await balance.save({ transaction });
    }
  }

  return LeaveBalance.findAll({
    where: { employee_id: employeeId },
    include: [{ model: LeaveType }],
    order: [['leave_type_id', 'ASC']],
    transaction,
  });
};

const getEmployeeLeaveBreakdown = async (employeeId, transaction = null) => {
  await ensureLeaveTypeCatalog(transaction);

  const employee = await User.findByPk(employeeId, { transaction });
  if (!employee) {
    return null;
  }

  const policyMap = await getEmployeeLeavePolicyMap(employee, transaction);
  const joinDate = getEmployeeJoinDate(employee);
  const serviceMonths = monthsCompletedSince(joinDate);

  const leaveTypes = await LeaveType.findAll({ transaction, order: [['id', 'ASC']] });
  const approvedLeaves = await EmployeeLeave.findAll({
    where: {
      employee_id: employeeId,
      status: 'approved',
    },
    transaction,
  });
  const credits = await LeaveCredit.findAll({
    where: { employee_id: employeeId },
    include: [
      { model: LeaveType },
      { model: User, as: 'creator', attributes: ['id', 'name', 'email', 'role'], required: false },
    ],
    order: [['createdAt', 'DESC']],
    transaction,
  });

  const approvedByType = approvedLeaves.reduce((acc, leave) => {
    const days = dayCountInclusive(leave.from_date, leave.to_date);
    acc[leave.leave_type_id] = (acc[leave.leave_type_id] || 0) + days;
    return acc;
  }, {});

  const creditsByType = credits.reduce((acc, credit) => {
    const days = Number(credit.days);
    acc[credit.leave_type_id] = (acc[credit.leave_type_id] || 0) + (Number.isFinite(days) ? days : 0);
    return acc;
  }, {});

  const rows = leaveTypes.map((leaveType) => {
    const policy = policyMap.get(Number(leaveType.id));
    const annualLimit = getPolicyAnnualLimit(leaveType, policy);
    const monthlyAccrual = annualLimit / 12;
    const earned = decimal(Math.min(annualLimit, serviceMonths * monthlyAccrual));
    const credited = decimal(creditsByType[leaveType.id] || 0);
    const used = decimal(approvedByType[leaveType.id] || 0);
    const remaining = decimal(Math.max(0, earned + credited - used));

    return {
      leave_type_id: leaveType.id,
      leave_type_name: leaveType.name,
      annual_limit: annualLimit,
      monthly_accrual: decimal(monthlyAccrual),
      earned,
      credited,
      used,
      remaining,
      policy: policy ? {
        id: policy.id,
        unit_code: policy.unit_code,
      } : null,
    };
  });

  return {
    employee: {
      id: employee.id,
      name: employee.name,
      email: employee.email,
      role: employee.role,
      unit_code: employee.unit_code,
      join_date: employee.join_date,
      service_months: serviceMonths,
    },
    rows,
    credits,
  };
};

const getApprovedLeavesForRange = async ({ employeeIds, fromDate, toDate, transaction = null }) => {
  if (!employeeIds.length) return [];

  return EmployeeLeave.findAll({
    where: {
      employee_id: { [Op.in]: employeeIds },
      status: 'approved',
      from_date: { [Op.lte]: dateOnly(toDate) },
      to_date: { [Op.gte]: dateOnly(fromDate) },
    },
    include: [
      {
        model: LeaveType,
      },
    ],
    order: [['from_date', 'ASC']],
    transaction,
  });
};

const findApprovedLeaveOnDate = async (employeeId, onDate, transaction = null) => {
  return EmployeeLeave.findOne({
    where: {
      employee_id: employeeId,
      status: 'approved',
      from_date: { [Op.lte]: dateOnly(onDate) },
      to_date: { [Op.gte]: dateOnly(onDate) },
    },
    include: [{ model: LeaveType }],
    transaction,
  });
};

module.exports = {
  dateOnly,
  dayCountInclusive,
  monthsCompletedSince,
  ensureHrmsTables,
  ensureLeaveTypeCatalog,
  ensureLeaveBalancesForEmployee,
  syncEmployeeLeaveBalances,
  getEmployeeLeaveBreakdown,
  getEmployeeLeavePolicyMap,
  getPolicyAnnualLimit,
  getApprovedLeavesForRange,
  findApprovedLeaveOnDate,
};

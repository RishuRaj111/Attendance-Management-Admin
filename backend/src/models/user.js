'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class User extends Model {
    static associate(models) {
      User.hasMany(models.Attendance, { foreignKey: 'user_id' });
      User.hasMany(models.SupervisorUnit, { foreignKey: 'supervisor_id', as: 'assignedUnits' });
      User.hasOne(models.EmployeeSalary, { foreignKey: 'employee_id', as: 'salary' });
      User.hasMany(models.Payroll, { foreignKey: 'employee_id', as: 'payrollRecords' });
      User.hasMany(models.EmployeeLeave, { foreignKey: 'employee_id', as: 'leaveRecords' });
      User.hasMany(models.Payslip, { foreignKey: 'employee_id', as: 'payslips' });
    }
  }

  User.init(
    {
      name: DataTypes.STRING,
      email: { type: DataTypes.STRING, unique: true },
      emp_code: {type: DataTypes.STRING,allowNull: true},
      phone: DataTypes.STRING,
      password: DataTypes.STRING,
      role: DataTypes.STRING, // 'admin', 'employee', 'supervisor'
      join_date: DataTypes.DATEONLY,
      unit_name: DataTypes.STRING,
      unit_code: DataTypes.STRING,
      latitude: DataTypes.DECIMAL(10, 8),
      longitude: DataTypes.DECIMAL(11, 8),
      status: { type: DataTypes.BOOLEAN, defaultValue: true },
      device_id: { type: DataTypes.STRING, allowNull: true },
      device_model: { type: DataTypes.STRING, allowNull: true },
    },
    {
      sequelize,
      modelName: 'User',
    }
  );

  return User;
};

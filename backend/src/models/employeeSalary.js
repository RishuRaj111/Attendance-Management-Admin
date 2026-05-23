'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class EmployeeSalary extends Model {
    static associate(models) {
      EmployeeSalary.belongsTo(models.User, { foreignKey: 'employee_id', as: 'employee' });
    }
  }

  EmployeeSalary.init(
    {
      employee_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        unique: true,
      },
      basic: {
        type: DataTypes.DECIMAL(12, 2),
        allowNull: false,
        defaultValue: 0,
      },
      hra: {
        type: DataTypes.DECIMAL(12, 2),
        allowNull: false,
        defaultValue: 0,
      },
      allowances: {
        type: DataTypes.DECIMAL(12, 2),
        allowNull: false,
        defaultValue: 0,
      },
      bonus: {
        type: DataTypes.DECIMAL(12, 2),
        allowNull: false,
        defaultValue: 0,
      },
      tax_percent: {
        type: DataTypes.DECIMAL(5, 2),
        allowNull: false,
        defaultValue: 0,
      },
      pf_deduction: {
        type: DataTypes.DECIMAL(12, 2),
        allowNull: false,
        defaultValue: 0,
      },
      other_deductions: {
        type: DataTypes.DECIMAL(12, 2),
        allowNull: false,
        defaultValue: 0,
      },
    },
    {
      sequelize,
      modelName: 'EmployeeSalary',
      tableName: 'employee_salary',
    }
  );

  return EmployeeSalary;
};

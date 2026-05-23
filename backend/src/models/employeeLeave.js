'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class EmployeeLeave extends Model {
    static associate(models) {
      EmployeeLeave.belongsTo(models.User, { foreignKey: 'employee_id', as: 'employee' });
      EmployeeLeave.belongsTo(models.LeaveType, { foreignKey: 'leave_type_id' });
      EmployeeLeave.belongsTo(models.User, { foreignKey: 'approved_by', as: 'approver' });
    }
  }

  EmployeeLeave.init(
    {
      employee_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      leave_type_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      from_date: {
        type: DataTypes.DATEONLY,
        allowNull: false,
      },
      to_date: {
        type: DataTypes.DATEONLY,
        allowNull: false,
      },
      status: {
        type: DataTypes.ENUM('pending', 'approved', 'rejected'),
        allowNull: false,
        defaultValue: 'pending',
      },
      applied_by: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      approved_by: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      reason: {
        type: DataTypes.TEXT,
        allowNull: false,
      },
    },
    {
      sequelize,
      modelName: 'EmployeeLeave',
      tableName: 'employee_leaves',
    }
  );

  return EmployeeLeave;
};

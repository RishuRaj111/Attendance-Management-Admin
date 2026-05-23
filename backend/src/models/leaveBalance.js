'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class LeaveBalance extends Model {
    static associate(models) {
      LeaveBalance.belongsTo(models.User, { foreignKey: 'employee_id', as: 'employee' });
      LeaveBalance.belongsTo(models.LeaveType, { foreignKey: 'leave_type_id' });
    }
  }

  LeaveBalance.init(
    {
      employee_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      leave_type_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      remaining_days: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
        defaultValue: 0,
      },
    },
    {
      sequelize,
      modelName: 'LeaveBalance',
      tableName: 'leave_balances',
    }
  );

  return LeaveBalance;
};

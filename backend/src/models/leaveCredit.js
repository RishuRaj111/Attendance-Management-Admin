'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class LeaveCredit extends Model {
    static associate(models) {
      LeaveCredit.belongsTo(models.User, { foreignKey: 'employee_id', as: 'employee' });
      LeaveCredit.belongsTo(models.LeaveType, { foreignKey: 'leave_type_id' });
      LeaveCredit.belongsTo(models.User, { foreignKey: 'added_by', as: 'creator' });
    }
  }

  LeaveCredit.init(
    {
      employee_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      leave_type_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      days: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
        defaultValue: 0,
      },
      reason: {
        type: DataTypes.TEXT,
        allowNull: false,
      },
      added_by: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
    },
    {
      sequelize,
      modelName: 'LeaveCredit',
      tableName: 'leave_credits',
    }
  );

  return LeaveCredit;
};

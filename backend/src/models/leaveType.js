'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class LeaveType extends Model {
    static associate(models) {
      LeaveType.hasMany(models.EmployeeLeave, { foreignKey: 'leave_type_id' });
      LeaveType.hasMany(models.LeaveBalance, { foreignKey: 'leave_type_id' });
    }
  }

  LeaveType.init(
    {
      name: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true,
      },
      is_paid: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
      annual_limit: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
    },
    {
      sequelize,
      modelName: 'LeaveType',
      tableName: 'leave_types',
    }
  );

  return LeaveType;
};

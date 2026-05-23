'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class LeavePolicy extends Model {
    static associate(models) {
      LeavePolicy.belongsTo(models.LeaveType, { foreignKey: 'leave_type_id' });
    }
  }

  LeavePolicy.init(
    {
      unit_code: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      leave_type_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      annual_limit: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
        defaultValue: 0,
      },
    },
    {
      sequelize,
      modelName: 'LeavePolicy',
      tableName: 'leave_policies',
    }
  );

  return LeavePolicy;
};

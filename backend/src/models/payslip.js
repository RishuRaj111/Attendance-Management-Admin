'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Payslip extends Model {
    static associate(models) {
      Payslip.belongsTo(models.User, { foreignKey: 'employee_id', as: 'employee' });
    }
  }

  Payslip.init(
    {
      employee_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      month: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      year: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      file_url: {
        type: DataTypes.STRING,
        allowNull: false,
      },
    },
    {
      sequelize,
      modelName: 'Payslip',
      tableName: 'payslips',
    }
  );

  return Payslip;
};

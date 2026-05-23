'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Attendance extends Model {
    static associate(models) {
      Attendance.belongsTo(models.User, { foreignKey: 'user_id' });
    }
  }

  Attendance.init(
    {
      user_id: DataTypes.INTEGER,
      check_in_time: DataTypes.DATE,
      check_out_time: DataTypes.DATE,
      date: DataTypes.DATEONLY,
      status: DataTypes.STRING,
    },
    {
      sequelize,
      modelName: 'Attendance',
    }
  );

  return Attendance;
};

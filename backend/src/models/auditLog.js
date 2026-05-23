'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class AuditLog extends Model {
    static associate(models) {
      AuditLog.belongsTo(models.User, { foreignKey: 'performed_by', as: 'performer' });
      AuditLog.belongsTo(models.User, { foreignKey: 'target_user_id', as: 'targetUser' });
    }
  }

  AuditLog.init(
    {
      action: DataTypes.STRING,
      performed_by: DataTypes.INTEGER,
      target_user_id: DataTypes.INTEGER,
      details: DataTypes.TEXT,
      ip_address: DataTypes.STRING
    },
    {
      sequelize,
      modelName: 'AuditLog',
    }
  );

  return AuditLog;
};

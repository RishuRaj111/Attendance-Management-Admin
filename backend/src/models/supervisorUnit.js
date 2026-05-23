'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class SupervisorUnit extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      SupervisorUnit.belongsTo(models.User, { foreignKey: 'supervisor_id', as: 'supervisor' });
    }
  }

  SupervisorUnit.init(
    {
      supervisor_id: {
        type: DataTypes.INTEGER,
        allowNull: false
      },
      unit_code: {
        type: DataTypes.STRING,
        allowNull: false
      }
    },
    {
      sequelize,
      modelName: 'SupervisorUnit',
      tableName: 'SupervisorUnits' // Use plural table name
    }
  );

  return SupervisorUnit;
};

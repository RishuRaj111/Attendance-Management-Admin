module.exports = (sequelize, DataTypes) => {
  const Announcement = sequelize.define("Announcement", {
    message: {
      type: DataTypes.TEXT,
      allowNull: false
    },
    active: {
      type: DataTypes.BOOLEAN,
      defaultValue: true
    }
  });

  return Announcement;
};

'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    await queryInterface.addColumn("Users", "emp_code", {
      type: Sequelize.STRING,
      allowNull: true,        // NULL for admin
      unique: true,           // Must be unique when used
    });
  },

  async down (queryInterface, Sequelize) {
     await queryInterface.removeColumn("Users", "emp_code");
  }
};

// src/server.js
require('dotenv').config();
const app = require('./app');
const { sequelize } = require('./models');
const { schedulePayrollRun } = require('./services/payrollScheduler');
const { ensureHrmsTables } = require('./utils/leaveUtils');

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  let retries = 5;

  while (retries) {
    try {
      await sequelize.authenticate();
      console.log("Database connected successfully!");
      await ensureHrmsTables();

      app.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
        schedulePayrollRun();
      });

      return; // exit loop once connected
    } catch (err) {
      retries -= 1;
      console.error(
        `Database connection failed. Retries left: ${retries}`,
        err.message
      );

      if (!retries) {
        console.error("Could not connect to database. Exiting.");
        process.exit(1);
      }

      // wait 5 seconds before retry
      await new Promise(res => setTimeout(res, 5000));
    }
  }
};

startServer();

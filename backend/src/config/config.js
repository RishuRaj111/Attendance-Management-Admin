// require('dotenv').config();

// module.exports = {
//   development: {
//     username: process.env.DB_USER || "postgres",
//     password: process.env.DB_PASS || "admin",
//     database: process.env.DB_NAME || "Attendance",
//     host: process.env.DB_HOST || "127.0.0.1",
//     dialect: "postgres",
//     port: process.env.DB_PORT || 5432
//   }
// };

require('dotenv').config();

const baseConfig = {
  username: process.env.DB_USER,
  password: process.env.DB_PASS,
  database: process.env.DB_NAME,
  host: process.env.DB_HOST,
  port: process.env.DB_PORT || 5432,
  dialect: 'postgres',
};

module.exports = {
  development: baseConfig,
  production: baseConfig,
};

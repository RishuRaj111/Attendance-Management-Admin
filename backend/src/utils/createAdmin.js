// src/utils/createAdmin.js
const bcrypt = require('bcrypt');
const { User } = require('../models');

async function createAdmin() {
  try {
    const email = 'admin@example.com';
    const password = 'Admin@123';

    const existing = await User.findOne({ where: { email } });
    if (existing) {
      console.log('Admin already exists');
      return;
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    await User.create({
      name: 'Super Admin',
      email,
      phone: '9999999999',
      password: hashedPassword,
      role: 'admin',
    });

    console.log('Admin created successfully');
  } catch (err) {
    console.error('Error creating admin:', err);
  }
}

module.exports = createAdmin;

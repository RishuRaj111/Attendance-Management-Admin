// src/controllers/authController.js
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { User, SupervisorUnit } = require('../models');
const { validationResult } = require('express-validator');
const e = require('cors');

const generateToken = (user, units = []) => {
  return jwt.sign(
    { id: user.id, role: user.role, units },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

// POST /api/auth/login
exports.login = async (req, res) => {
  try {
    // validate input
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email, password, device_id, device_model } = req.body;

    const user = await User.findOne({ where: { email } });
    if (!user) {
      return res.status(400).json({ message: 'Invalid email or password' });
    }

    // check password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid email or password' });
    }

    // Fetch assigned units if supervisor
    let assignedUnits = [];
    if (user.role === 'supervisor') {
      const unitsDocs = await SupervisorUnit.findAll({
        where: { supervisor_id: user.id },
        attributes: ['unit_code']
      });
      assignedUnits = unitsDocs.map(u => u.unit_code);
    }

    // Admin or Supervisor login (Bypass device binding if admin, maybe strict for supervisor? 
    // Requirement says "Supervisor logs in via same login page", "Device resets" implies supervisors might need device binding or manage it?
    // User request says "Supervisor CANNOT: View system-wide units"
    // Let's assume Supervisor follows similar device rules to Employee OR Admin?
    // "Supervisor logs in via same login page". 
    // "Log: Device resets".
    // For now, let's allow basic login for Supervisor without strict device binding unless specified.
    // Actually, distinct roles: Admin, Supervisor, Employee.
    // Admin login code block:
    if (user.role === 'admin' || user.role === 'supervisor') {
      const token = generateToken(user, assignedUnits);
      return res.json({
        message: `${user.role} login successful`,
        token,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          units: assignedUnits
        }
      });
    }

    if (!device_id) {
       return res.status(400).json({ message: 'device_id is required for employees.' });
    }

    // account disabled
    if (!user.status) {
      return res.status(403).json({ message: 'Your account is disabled. Contact admin.' });
    }

    // Device binding logic
    if (!user.device_id) {
      // first successful login on this account -> bind device
      user.device_id = device_id;
      user.device_model = device_model || null;
      await user.save();
      // Optionally log: "Device bound to user"
      const token = generateToken(user);
      return res.json({
        message: 'Login successful. Device bound to account.',
        token,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          device_id: user.device_id,
          device_model: user.device_model
        }
      });
    } else if (user.device_id !== device_id) {
      // Device mismatch
      return res.status(403).json({
        message: 'Device mismatch. This account is linked to a different device. Contact admin to reset device.'
      });
    }

    // device matches -> normal login
    const token = generateToken(user);
    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        device_id: user.device_id,
        device_model: user.device_model
      }
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// GET /api/auth/me
exports.getMe = async (req, res) => {
  // req.user is already attached by authMiddleware.protect
  res.json({ user: req.user });
};

  // POST /api/auth/register-employee (admin only)
  exports.registerEmployee = async (req, res) => {
    try {
      // validate input
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const {
      name,
      emp_code,
      email,
      phone,
      password,
      role,
      join_date,
      unit_name,
      unit_code,
      latitude,
      longitude,
      } = req.body;

      // prevent normal users from creating admins, but allow supervisors
      let finalRole = 'employee';
      const normalizedRole = String(role || '').toLowerCase();
      if (normalizedRole === 'admin') finalRole = 'admin';
      if (normalizedRole === 'supervisor') finalRole = 'supervisor';

      if (normalizedRole === "employee" && !emp_code) {
        return res.status(400).json({ message: "Employee code is required" });
      }


      // check if email already exists
      const existing = await User.findOne({ where: { email } });
      if (existing) {
        return res.status(400).json({ message: 'Email already in use' });
      }

      // hash password
      const hashedPassword = await bcrypt.hash(password, 10);

      const newUser = await User.create({
        name,
        email,
        emp_code,
        phone,
        password: hashedPassword,
        role: finalRole,
        unit_name,
        unit_code,
        join_date: join_date || new Date().toISOString().slice(0, 10),
        latitude,
        longitude,
        status: true
      });

      // If role is supervisor, assign the selected unit immediately
      if (finalRole === 'supervisor' && unit_code) {
        await SupervisorUnit.create({
          supervisor_id: newUser.id,
          unit_code: unit_code
        });
      }

      res.status(201).json({
        message: 'Employee registered successfully',
        user: {
          id: newUser.id,
          name: newUser.name,
          emp_code: newUser.emp_code,
          email: newUser.email,
          phone: newUser.phone,
          role: newUser.role,
        },
      });
    } catch (error) {
      console.error('Register employee error:', error);
      res.status(500).json({ message: 'Server error' });
    }
  };


  exports.updateUserStatus = async (req, res) => {
  try {
    const { userId } = req.params;
    const { status } = req.body;

    const user = await User.findByPk(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    user.status = status;
    await user.save();

    res.json({ message: 'User status updated', user });
  } catch (error) {
    console.error('Update user status error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};


// src/controllers/authController.js
exports.resetDevice = async (req, res) => {
  try {
    const { userId } = req.params;
    const user = await User.findByPk(userId);
    if (!user) return res.status(404).json({ message: 'User not found' });

    user.device_id = null;
    user.device_model = null;
    await user.save();

    // Audit Log
    const logAudit = require('../utils/logger');
    // Note: req.user might be the admin making the request
    // We need to ensure who is performing this. 
    // Usually reset device is an admin action.
    // If req.user is available (via middleware), use it.
    if(req.user) {
      await logAudit({
        action: 'DEVICE_RESET',
        performedBy: req.user.id,
        targetUserId: user.id,
        details: 'Device binding reset by admin',
        req
      });
    }

    return res.json({ message: 'Device binding reset. User can login from a new device.' });
  } catch (err) {
    console.error('resetDevice error:', err);
    return res.status(500).json({ message: 'Server error' });
  }
};

exports.getUserById = async (req, res) => {
  try {
    const { userId } = req.params;
    const user = await User.findByPk(userId, {
      attributes: { exclude: ['password'] } // don't return password
    });
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json({ user });
  } catch (err) {
    console.error('getUserById error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};


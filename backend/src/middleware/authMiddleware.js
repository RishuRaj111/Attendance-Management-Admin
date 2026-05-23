// src/middleware/authMiddleware.js
const jwt = require('jsonwebtoken');
const { User } = require('../models');

exports.protect = async (req, res, next) => {
  try {
    let token;

    // Expect header: Authorization: Bearer <token>
    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith('Bearer ')
    ) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return res.status(401).json({ message: 'Not authorized, no token' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // decoded: { id, role, units, iat, exp }
    const user = await User.findByPk(decoded.id);

    if (!user) {
      return res.status(401).json({ message: 'User not found for this token' });
    }

    req.user = user;
    req.user = user;

    // Always fetch fresh units for supervisors to handle real-time assignments
    if (user.role === 'supervisor') {
       const { SupervisorUnit } = require('../models');
       const unitsDocs = await SupervisorUnit.findAll({
          where: { supervisor_id: user.id },
          attributes: ['unit_code']
       });
       req.user.units = unitsDocs.map(u => u.unit_code);
       console.log(`[DEBUG Middleware] Supervisor ${user.id} Fresh Units: ${JSON.stringify(req.user.units)}`);
    } else if(decoded.units) {
      req.user.units = decoded.units;
    }

    next();
  } catch (error) {
    console.error('Auth error:', error);
    return res.status(401).json({ message: 'Not authorized, token failed' });
  }
};

// Generic Role Check
exports.authorizeRole = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ message: `Access denied. Requires one of: ${roles.join(', ')}` });
    }
    next();
  };
};

// Check Unit Access (Admin has all access)
// Expects unit code in req.query.unit OR req.body.unit_code OR req.params.unitCode
exports.checkUnitAccess = (req, res, next) => {
  // Admin bypass
  if (req.user.role === 'admin') {
    return next();
  }

  // Supervisor Check
  if (req.user.role === 'supervisor') {
    const targetUnit = req.query.unit || req.body.unit_code || req.params.unitCode;
    
    if (!targetUnit) {
      // If endpoint requires specific unit context and none provided, warn? 
      // Or maybe this is used on endpoints that OPTIONALLY filter?
      // If strictly mapped to a unit action, targetUnit should be present.
      // If this middleware is used, we assume unit context is needed.
      return res.status(400).json({ message: 'Unit identifier is required for verification.' });
    }

    const assignedUnits = req.user.units || [];
    if (!assignedUnits.includes(targetUnit)) {
       return res.status(403).json({ message: 'Access denied. You are not assigned to this unit.' });
    }
    return next();
  }

  return res.status(403).json({ message: 'Access denied.' });
};

// Allow only admin role (Legacy support)
exports.adminOnly = (req, res, next) => {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Admin access only' });
  }
  next();
};

exports.employeeOnly = (req, res, next) => {
  // req.user should already be attached by protect
  if (!req.user || req.user.role !== 'employee') {
    return res.status(403).json({ message: 'Access denied. Employee role required.' });
  }
  next();
};
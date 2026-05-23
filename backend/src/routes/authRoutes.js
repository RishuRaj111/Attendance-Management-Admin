// src/routes/authRoutes.js
const express = require('express');
const { body } = require('express-validator');
const authController = require('../controllers/authControllers');
const { protect, adminOnly } = require('../middleware/authMiddleware');

const router = express.Router();

// POST /api/auth/login
router.post(
  '/login',
  [
    body('email').isEmail().withMessage('Valid email is required'),
    body('password').notEmpty().withMessage('Password is required'),
    body('device_id').optional(),
    body('device_model').optional()
  ],
  authController.login
);

// GET /api/auth/me
router.get('/me', protect, authController.getMe);

// POST /api/auth/register-employee (admin only)
router.post(
  '/register-employee',
  protect,
  adminOnly,
  [
    body('name').notEmpty().withMessage('Name is required'),
    body('email').isEmail().withMessage('Valid email is required'),
    body('phone').notEmpty().withMessage('Phone is required'),
    body('password')
      .isLength({ min: 6 })
      .withMessage('Password must be at least 6 characters'),
    body('join_date').optional().isISO8601().withMessage('join_date must be a valid date'),
    body('unit_name').optional().isString(),
    body('unit_code').optional().isString(),
    body('latitude').optional().isFloat(),
    body('longitude').optional().isFloat(),

  ],
  authController.registerEmployee
);

router.patch(
  '/user-status/:userId',
  protect,
  adminOnly,
  [
    body('status').isBoolean().withMessage('Status must be boolean')
  ],
  authController.updateUserStatus
);

router.patch(
  '/reset-device/:userId',
  protect,
  adminOnly,
  authController.resetDevice
);

router.get(
  '/user/:userId',
  protect,
  adminOnly,
  authController.getUserById
);



module.exports = router;

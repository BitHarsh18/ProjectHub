/**
 * routes/userRoutes.js
 * User profile routes — both protected.
 */
const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const { getProfile, updateProfile } = require('../controllers/userController');
const { protect } = require('../middleware/authMiddleware');

// Validation for profile update
const updateValidation = [
  body('full_name').optional().trim().isLength({ min: 2, max: 100 })
    .withMessage('Name must be 2–100 characters'),
  body('new_password').optional().isLength({ min: 6 })
    .withMessage('New password must be at least 6 characters'),
];

router.get('/profile', protect, getProfile);
router.put('/update', protect, updateValidation, updateProfile);

module.exports = router;

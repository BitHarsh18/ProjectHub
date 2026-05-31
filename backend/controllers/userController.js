/**
 * controllers/userController.js
 * Handles user profile viewing and updates.
 * Old password must be verified before changing password.
 */
const { validationResult } = require('express-validator');
const bcrypt = require('bcryptjs');
const User = require('../models/userModel');

// ─────────────────────────────────────────────
// @route   GET /api/user/profile
// @desc    Get logged-in user's profile
// @access  Private
// ─────────────────────────────────────────────
const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }
    return res.status(200).json({ success: true, data: user });
  } catch (error) {
    console.error('getProfile error:', error);
    return res.status(500).json({ success: false, message: 'Server error fetching profile.' });
  }
};

// ─────────────────────────────────────────────
// @route   PUT /api/user/update
// @desc    Update user profile (name and/or password)
// @access  Private
// ─────────────────────────────────────────────
const updateProfile = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  const { full_name, old_password, new_password } = req.body;

  try {
    // Fetch user with password for verification
    const user = await User.findById(req.user._id).select('+password');

    // Update full name if provided
    if (full_name && full_name.trim()) {
      user.full_name = full_name.trim();
    }

    // Update password if both old and new are provided
    if (old_password && new_password) {
      const isMatch = await user.matchPassword(old_password);
      if (!isMatch) {
        return res.status(400).json({ success: false, message: 'Old password is incorrect.' });
      }
      if (new_password.length < 6) {
        return res.status(400).json({ success: false, message: 'New password must be at least 6 characters.' });
      }
      user.password = new_password; // Will be hashed by pre-save hook
    }

    await user.save();

    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      data: {
        id: user._id,
        full_name: user.full_name,
        email: user.email,
        created_at: user.created_at,
      },
    });
  } catch (error) {
    console.error('updateProfile error:', error);
    return res.status(500).json({ success: false, message: 'Server error updating profile.' });
  }
};

module.exports = { getProfile, updateProfile };

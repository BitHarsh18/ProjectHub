/**
 * routes/projectRoutes.js
 * All project routes are protected by JWT middleware.
 */
const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const {
  getProjects,
  createProject,
  updateProject,
  deleteProject,
} = require('../controllers/projectController');
const { protect } = require('../middleware/authMiddleware');

// Validation rules for project create/update
const projectValidation = [
  body('project_name').trim().notEmpty().withMessage('Project name is required')
    .isLength({ max: 150 }).withMessage('Name cannot exceed 150 characters'),
  body('start_date').isISO8601().withMessage('Valid start date is required'),
  body('end_date').isISO8601().withMessage('Valid end date is required'),
  body('status').optional().isIn(['Active', 'Completed', 'On Hold']).withMessage('Invalid status'),
];

router.route('/')
  .get(protect, getProjects)
  .post(protect, projectValidation, createProject);

router.route('/:id')
  .put(protect, projectValidation, updateProject)
  .delete(protect, deleteProject);

module.exports = router;

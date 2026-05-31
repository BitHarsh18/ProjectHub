/**
 * routes/taskRoutes.js
 * All task routes are protected by JWT middleware.
 */
const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const {
  getTasksByProject,
  createTask,
  updateTask,
  deleteTask,
} = require('../controllers/taskController');
const { protect } = require('../middleware/authMiddleware');

// Validation rules for task create/update
const taskValidation = [
  body('title').trim().notEmpty().withMessage('Task title is required')
    .isLength({ max: 200 }).withMessage('Title cannot exceed 200 characters'),
  body('due_date').isISO8601().withMessage('Valid due date is required'),
  body('priority').optional().isIn(['Low', 'Medium', 'High']).withMessage('Invalid priority'),
  body('status').optional().isIn(['Pending', 'In Progress', 'Completed']).withMessage('Invalid status'),
];

router.get('/:projectId', protect, getTasksByProject);
router.post('/', protect, taskValidation, createTask);
router.put('/:id', protect, taskValidation, updateTask);
router.delete('/:id', protect, deleteTask);

module.exports = router;

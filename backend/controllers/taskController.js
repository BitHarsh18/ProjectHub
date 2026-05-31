/**
 * controllers/taskController.js
 * CRUD operations for Tasks within a Project.
 * Enforces ownership: user must own the parent project.
 */
const { validationResult } = require('express-validator');
const Task = require('../models/taskModel');
const Project = require('../models/projectModel');

// Helper: verify the project belongs to the current user
const verifyProjectOwner = async (projectId, userId) => {
  const project = await Project.findOne({ _id: projectId, user_id: userId });
  return project;
};

// ─────────────────────────────────────────────
// @route   GET /api/tasks/:projectId
// @desc    Get all tasks for a project
// @access  Private
// ─────────────────────────────────────────────
const getTasksByProject = async (req, res) => {
  try {
    const project = await verifyProjectOwner(req.params.projectId, req.user._id);
    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found.' });
    }

    const tasks = await Task.find({ project_id: req.params.projectId }).sort({ created_at: -1 });
    return res.status(200).json({ success: true, data: tasks });
  } catch (error) {
    console.error('getTasksByProject error:', error);
    return res.status(500).json({ success: false, message: 'Server error fetching tasks.' });
  }
};

// ─────────────────────────────────────────────
// @route   POST /api/tasks
// @desc    Create a new task inside a project
// @access  Private
// ─────────────────────────────────────────────
const createTask = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  const { project_id, title, description, assigned_to, due_date, priority, status } = req.body;

  try {
    // Ensure the project belongs to this user
    const project = await verifyProjectOwner(project_id, req.user._id);
    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found.' });
    }

    const task = await Task.create({
      project_id,
      user_id: req.user._id,
      title,
      description,
      assigned_to,
      due_date,
      priority: priority || 'Medium',
      status: status || 'Pending',
    });

    return res.status(201).json({ success: true, message: 'Task created successfully.', data: task });
  } catch (error) {
    console.error('createTask error:', error);
    return res.status(500).json({ success: false, message: 'Server error creating task.' });
  }
};

// ─────────────────────────────────────────────
// @route   PUT /api/tasks/:id
// @desc    Update a task (owner only)
// @access  Private
// ─────────────────────────────────────────────
const updateTask = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  try {
    const task = await Task.findOne({ _id: req.params.id, user_id: req.user._id });
    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found.' });
    }

    const { title, description, assigned_to, due_date, priority, status } = req.body;
    if (title !== undefined) task.title = title;
    if (description !== undefined) task.description = description;
    if (assigned_to !== undefined) task.assigned_to = assigned_to;
    if (due_date !== undefined) task.due_date = due_date;
    if (priority !== undefined) task.priority = priority;
    if (status !== undefined) task.status = status;

    await task.save();
    return res.status(200).json({ success: true, message: 'Task updated successfully.', data: task });
  } catch (error) {
    console.error('updateTask error:', error);
    return res.status(500).json({ success: false, message: 'Server error updating task.' });
  }
};

// ─────────────────────────────────────────────
// @route   DELETE /api/tasks/:id
// @desc    Delete a task (owner only)
// @access  Private
// ─────────────────────────────────────────────
const deleteTask = async (req, res) => {
  try {
    const task = await Task.findOne({ _id: req.params.id, user_id: req.user._id });
    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found.' });
    }

    await task.deleteOne();
    return res.status(200).json({ success: true, message: 'Task deleted successfully.' });
  } catch (error) {
    console.error('deleteTask error:', error);
    return res.status(500).json({ success: false, message: 'Server error deleting task.' });
  }
};

module.exports = { getTasksByProject, createTask, updateTask, deleteTask };

/**
 * controllers/projectController.js
 * CRUD operations for Projects.
 * Each operation is scoped to the authenticated user (req.user._id).
 */
const { validationResult } = require('express-validator');
const Project = require('../models/projectModel');
const Task = require('../models/taskModel');

// ─────────────────────────────────────────────
// @route   GET /api/projects
// @desc    Get all projects for logged-in user
// @access  Private
// ─────────────────────────────────────────────
const getProjects = async (req, res) => {
  try {
    // Fetch all projects belonging to this user, newest first
    const projects = await Project.find({ user_id: req.user._id }).sort({ created_at: -1 });

    // Attach task counts for each project
    const projectsWithCounts = await Promise.all(
      projects.map(async (project) => {
        const totalTasks = await Task.countDocuments({ project_id: project._id });
        const completedTasks = await Task.countDocuments({
          project_id: project._id,
          status: 'Completed',
        });
        return {
          ...project.toObject(),
          totalTasks,
          completedTasks,
          completionPercentage:
            totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0,
        };
      })
    );

    return res.status(200).json({ success: true, data: projectsWithCounts });
  } catch (error) {
    console.error('getProjects error:', error);
    return res.status(500).json({ success: false, message: 'Server error fetching projects.' });
  }
};

// ─────────────────────────────────────────────
// @route   POST /api/projects
// @desc    Create a new project
// @access  Private
// ─────────────────────────────────────────────
const createProject = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  const { project_name, description, start_date, end_date, status } = req.body;

  try {
    const project = await Project.create({
      user_id: req.user._id,
      project_name,
      description,
      start_date,
      end_date,
      status: status || 'Active',
    });

    return res.status(201).json({
      success: true,
      message: 'Project created successfully.',
      data: { ...project.toObject(), totalTasks: 0, completedTasks: 0, completionPercentage: 0 },
    });
  } catch (error) {
    console.error('createProject error:', error);
    return res.status(500).json({ success: false, message: 'Server error creating project.' });
  }
};

// ─────────────────────────────────────────────
// @route   PUT /api/projects/:id
// @desc    Update a project (owner only)
// @access  Private
// ─────────────────────────────────────────────
const updateProject = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  try {
    const project = await Project.findOne({ _id: req.params.id, user_id: req.user._id });
    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found.' });
    }

    const { project_name, description, start_date, end_date, status } = req.body;
    if (project_name !== undefined) project.project_name = project_name;
    if (description !== undefined) project.description = description;
    if (start_date !== undefined) project.start_date = start_date;
    if (end_date !== undefined) project.end_date = end_date;
    if (status !== undefined) project.status = status;

    await project.save();

    // Reattach task counts
    const totalTasks = await Task.countDocuments({ project_id: project._id });
    const completedTasks = await Task.countDocuments({ project_id: project._id, status: 'Completed' });

    return res.status(200).json({
      success: true,
      message: 'Project updated successfully.',
      data: {
        ...project.toObject(),
        totalTasks,
        completedTasks,
        completionPercentage: totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0,
      },
    });
  } catch (error) {
    console.error('updateProject error:', error);
    return res.status(500).json({ success: false, message: 'Server error updating project.' });
  }
};

// ─────────────────────────────────────────────
// @route   DELETE /api/projects/:id
// @desc    Delete a project and all its tasks
// @access  Private
// ─────────────────────────────────────────────
const deleteProject = async (req, res) => {
  try {
    const project = await Project.findOne({ _id: req.params.id, user_id: req.user._id });
    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found.' });
    }

    // Cascade delete all tasks within this project
    await Task.deleteMany({ project_id: project._id });
    await project.deleteOne();

    return res.status(200).json({ success: true, message: 'Project and its tasks deleted.' });
  } catch (error) {
    console.error('deleteProject error:', error);
    return res.status(500).json({ success: false, message: 'Server error deleting project.' });
  }
};

module.exports = { getProjects, createProject, updateProject, deleteProject };

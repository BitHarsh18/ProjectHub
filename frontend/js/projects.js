/**
 * js/projects.js
 * Projects page logic:
 * - Load and render all projects as cards
 * - Create, edit, and delete projects via modals
 * - Status badges with color coding
 * - Progress bars per project
 */

// ── State ──────────────────────────────────────
let allProjects = [];
let editingProjectId = null;
let deletingProjectId = null;

document.addEventListener('DOMContentLoaded', async () => {
  if (!requireAuth()) return;

  initSidebar();
  initLogout();
  populateSidebarUser();
  initProjectModal();
  initDeleteProjectModal();

  await loadProjects();
});

// ─────────────────────────────────────────────
// LOAD PROJECTS
// ─────────────────────────────────────────────
async function loadProjects() {
  const grid = document.getElementById('projectsGrid');
  grid.innerHTML = `<div class="section-loader" style="grid-column:1/-1;"><div class="spinner"></div><span>Loading projects...</span></div>`;

  const { data, ok } = await apiCall('/projects');

  if (!ok) {
    grid.innerHTML = `<p style="color:var(--accent-danger);padding:2rem;grid-column:1/-1;">Failed to load projects: ${data.message}</p>`;
    showToast('error', 'Error', data.message);
    return;
  }

  allProjects = data.data || [];

  if (allProjects.length === 0) {
    grid.innerHTML = `
      <div class="empty-state" style="grid-column:1/-1;">
        <div class="empty-icon">📁</div>
        <h3>No projects yet</h3>
        <p>Create your first project to start organizing your work.</p>
        <button class="btn btn-primary" onclick="openCreateModal()">
          <i class="fas fa-plus"></i> Create First Project
        </button>
      </div>`;
    return;
  }

  grid.innerHTML = allProjects.map(p => renderProjectCard(p)).join('');
}

// ─────────────────────────────────────────────
// RENDER PROJECT CARD
// ─────────────────────────────────────────────
function renderProjectCard(p) {
  const pct = p.completionPercentage || 0;
  const statusClass = {
    'Active':    'badge-active',
    'Completed': 'badge-completed',
    'On Hold':   'badge-on-hold',
  }[p.status] || 'badge-active';

  return `
    <div class="project-card animate-fadeInUp" data-id="${p._id}">
      <div class="project-card-top">
        <h3 class="project-name">${escapeHtml(p.project_name)}</h3>
        <span class="badge ${statusClass}">${p.status}</span>
      </div>

      ${p.description ? `<p class="project-desc">${escapeHtml(p.description)}</p>` : ''}

      <div class="project-dates">
        <span><i class="fas fa-calendar-plus"></i> ${formatDate(p.start_date)}</span>
        <span><i class="fas fa-calendar-check"></i> ${formatDate(p.end_date)}</span>
      </div>

      <div class="project-progress">
        <div class="progress-bar-container">
          <div class="progress-bar" style="width:${pct}%"></div>
        </div>
        <div class="progress-label">
          <span>${p.completedTasks}/${p.totalTasks} tasks done</span>
          <span>${pct}%</span>
        </div>
      </div>

      <div class="project-footer">
        <div class="task-count">
          <i class="fas fa-list-check" style="color:var(--accent-primary);"></i>
          <span>${p.totalTasks} task${p.totalTasks !== 1 ? 's' : ''}</span>
          <a href="tasks.html" class="btn btn-outline btn-sm" style="margin-left:.5rem;">
            <i class="fas fa-eye"></i> View Tasks
          </a>
        </div>
        <div class="project-actions">
          <button class="btn btn-outline btn-sm" onclick="openEditModal('${p._id}')" title="Edit project">
            <i class="fas fa-pen-to-square"></i>
          </button>
          <button class="btn btn-danger btn-sm" onclick="openDeleteConfirm('${p._id}', '${escapeHtml(p.project_name)}')" title="Delete project">
            <i class="fas fa-trash"></i>
          </button>
        </div>
      </div>
    </div>
  `;
}

// ─────────────────────────────────────────────
// CREATE / EDIT MODAL
// ─────────────────────────────────────────────
function initProjectModal() {
  // Open buttons
  document.getElementById('openCreateProjectModal')?.addEventListener('click', openCreateModal);
  document.getElementById('closeProjectModal')?.addEventListener('click', closeProjectModal);
  document.getElementById('cancelProjectModal')?.addEventListener('click', closeProjectModal);
  document.getElementById('projectModal')?.addEventListener('click', (e) => {
    if (e.target === e.currentTarget) closeProjectModal();
  });
  document.getElementById('saveProjectBtn')?.addEventListener('click', saveProject);
}

function openCreateModal() {
  editingProjectId = null;
  document.getElementById('projectModalTitle').textContent = 'Create New Project';
  document.getElementById('projectForm').reset();
  document.getElementById('saveProjectBtn').querySelector('.btn-text').textContent = 'Create Project';
  clearFormErrors(document.getElementById('projectForm'));
  document.getElementById('projectModal').classList.add('active');
}

function openEditModal(id) {
  const project = allProjects.find(p => p._id === id);
  if (!project) return;

  editingProjectId = id;
  document.getElementById('projectModalTitle').textContent = 'Edit Project';
  document.getElementById('saveProjectBtn').querySelector('.btn-text').textContent = 'Save Changes';

  // Populate form
  document.getElementById('projectName').value   = project.project_name || '';
  document.getElementById('projectDesc').value   = project.description  || '';
  document.getElementById('startDate').value     = toInputDate(project.start_date);
  document.getElementById('endDate').value       = toInputDate(project.end_date);
  document.getElementById('projectStatus').value = project.status || 'Active';

  clearFormErrors(document.getElementById('projectForm'));
  document.getElementById('projectModal').classList.add('active');
}

function closeProjectModal() {
  document.getElementById('projectModal').classList.remove('active');
  editingProjectId = null;
}

async function saveProject() {
  const projectName = document.getElementById('projectName').value.trim();
  const description = document.getElementById('projectDesc').value.trim();
  const startDate   = document.getElementById('startDate').value;
  const endDate     = document.getElementById('endDate').value;
  const status      = document.getElementById('projectStatus').value;

  // Client-side validation
  clearFormErrors(document.getElementById('projectForm'));
  let valid = true;
  if (!projectName) { showFieldError('projectNameError'); valid = false; }
  if (!startDate)   { showFieldError('startDateError');   valid = false; }
  if (!endDate)     { showFieldError('endDateError');     valid = false; }
  if (!valid) return;

  const payload = { project_name: projectName, description, start_date: startDate, end_date: endDate, status };
  const btn = document.getElementById('saveProjectBtn');
  setButtonLoading(btn, true);

  let response;
  if (editingProjectId) {
    response = await apiCall(`/projects/${editingProjectId}`, 'PUT', payload);
  } else {
    response = await apiCall('/projects', 'POST', payload);
  }

  setButtonLoading(btn, false);
  const { data, ok } = response;

  if (ok && data.success) {
    showToast('success', editingProjectId ? 'Project updated!' : 'Project created!', data.message);
    closeProjectModal();
    await loadProjects();
  } else {
    const msg = data.errors?.[0]?.msg || data.message || 'Something went wrong.';
    showToast('error', 'Error', msg);
  }
}

// ─────────────────────────────────────────────
// DELETE MODAL
// ─────────────────────────────────────────────
function initDeleteProjectModal() {
  document.getElementById('closeDeleteProjectModal')?.addEventListener('click', closeDeleteProjectModal);
  document.getElementById('cancelDeleteProject')?.addEventListener('click', closeDeleteProjectModal);
  document.getElementById('deleteProjectModal')?.addEventListener('click', (e) => {
    if (e.target === e.currentTarget) closeDeleteProjectModal();
  });
  document.getElementById('confirmDeleteProject')?.addEventListener('click', confirmDeleteProject);
}

function openDeleteConfirm(id, name) {
  deletingProjectId = id;
  document.getElementById('deleteProjectName').textContent = name;
  document.getElementById('deleteProjectModal').classList.add('active');
}

function closeDeleteProjectModal() {
  document.getElementById('deleteProjectModal').classList.remove('active');
  deletingProjectId = null;
}

async function confirmDeleteProject() {
  if (!deletingProjectId) return;
  const btn = document.getElementById('confirmDeleteProject');
  setButtonLoading(btn, true);

  const { data, ok } = await apiCall(`/projects/${deletingProjectId}`, 'DELETE');
  setButtonLoading(btn, false);

  if (ok && data.success) {
    showToast('success', 'Project deleted', 'Project and all its tasks have been removed.');
    closeDeleteProjectModal();
    await loadProjects();
  } else {
    showToast('error', 'Delete failed', data.message);
    closeDeleteProjectModal();
  }
}

// ─────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────
function toInputDate(dateStr) {
  if (!dateStr) return '';
  return new Date(dateStr).toISOString().split('T')[0];
}

function escapeHtml(str) {
  if (!str) return '';
  return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
            .replace(/"/g,'&quot;').replace(/'/g,'&#39;');
}

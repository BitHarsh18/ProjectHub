/**
 * js/tasks.js
 * Tasks page logic:
 * - Project selector to load tasks per project
 * - Search by title, filter by status and priority
 * - Add, edit, delete tasks
 * - Overdue tasks highlighted in red
 * - Project completion percentage bar
 */

// ── State ──────────────────────────────────────
let allTasks = [];
let allProjects = [];
let currentProjectId = null;
let editingTaskId = null;
let deletingTaskId = null;

document.addEventListener('DOMContentLoaded', async () => {
  if (!requireAuth()) return;

  initSidebar();
  initLogout();
  populateSidebarUser();
  initTaskModal();
  initDeleteTaskModal();
  initFilters();

  // Load projects for dropdowns
  await loadProjectsForSelector();
});

// ─────────────────────────────────────────────
// LOAD PROJECTS (for selectors)
// ─────────────────────────────────────────────
async function loadProjectsForSelector() {
  const { data, ok } = await apiCall('/projects');
  if (!ok) {
    showToast('error', 'Failed to load projects', data.message);
    return;
  }

  allProjects = data.data || [];

  // Populate the page-level project selector
  const selector = document.getElementById('projectSelector');
  if (selector) {
    selector.innerHTML = `<option value="">-- Choose a project --</option>` +
      allProjects.map(p => `<option value="${p._id}">${escapeHtml(p.project_name)}</option>`).join('');

    selector.addEventListener('change', async () => {
      currentProjectId = selector.value || null;
      if (currentProjectId) {
        await loadTasks(currentProjectId);
      } else {
        resetTaskList();
      }
    });
  }

  // Populate the modal's project dropdown
  populateTaskProjectDropdown();
}

function populateTaskProjectDropdown() {
  const sel = document.getElementById('taskProjectSelect');
  if (!sel) return;
  sel.innerHTML = `<option value="">-- Select Project --</option>` +
    allProjects.map(p => `<option value="${p._id}">${escapeHtml(p.project_name)}</option>`).join('');
}

function resetTaskList() {
  document.getElementById('tasksList').innerHTML = `
    <div class="section-loader"><div class="spinner spinner-sm"></div><span>Select a project to view tasks...</span></div>`;
  document.getElementById('projectCompletionBar').style.display = 'none';
}

// ─────────────────────────────────────────────
// LOAD TASKS
// ─────────────────────────────────────────────
async function loadTasks(projectId) {
  const list = document.getElementById('tasksList');
  list.innerHTML = `<div class="section-loader"><div class="spinner"></div><span>Loading tasks...</span></div>`;

  const { data, ok } = await apiCall(`/tasks/${projectId}`);
  if (!ok) {
    list.innerHTML = `<p style="color:var(--accent-danger);padding:1rem;">Failed to load tasks: ${data.message}</p>`;
    showToast('error', 'Error', data.message);
    return;
  }

  allTasks = data.data || [];
  renderTasks();
  updateCompletionBar();
}

// ─────────────────────────────────────────────
// RENDER TASKS (with current filters)
// ─────────────────────────────────────────────
function renderTasks() {
  const list = document.getElementById('tasksList');
  const search   = (document.getElementById('taskSearch')?.value   || '').toLowerCase();
  const statFilt = document.getElementById('filterStatus')?.value  || '';
  const priofilt = document.getElementById('filterPriority')?.value || '';

  let tasks = allTasks.filter(t => {
    const matchSearch   = !search   || t.title.toLowerCase().includes(search);
    const matchStatus   = !statFilt || t.status === statFilt;
    const matchPriority = !priofilt || t.priority === priofilt;
    return matchSearch && matchStatus && matchPriority;
  });

  if (tasks.length === 0) {
    list.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">📝</div>
        <h3>${allTasks.length === 0 ? 'No tasks yet' : 'No matching tasks'}</h3>
        <p>${allTasks.length === 0
          ? 'Add your first task to this project.'
          : 'Try adjusting your filters or search term.'}</p>
        ${allTasks.length === 0
          ? `<button class="btn btn-primary btn-sm" onclick="openCreateTaskModal()">
               <i class="fas fa-plus"></i> Add First Task
             </button>`
          : ''}
      </div>`;
    return;
  }

  list.innerHTML = tasks.map(t => renderTaskItem(t)).join('');
}

// ─────────────────────────────────────────────
// RENDER SINGLE TASK ITEM
// ─────────────────────────────────────────────
function renderTaskItem(t) {
  const isOverdue = t.status !== 'Completed' && new Date(t.due_date) < new Date();
  const isCompleted = t.status === 'Completed';

  const statusBadgeClass = {
    'Pending':     'badge-pending',
    'In Progress': 'badge-in-progress',
    'Completed':   'badge-completed',
  }[t.status] || 'badge-pending';

  const priorityBadgeClass = {
    'High':   'badge-high',
    'Medium': 'badge-medium',
    'Low':    'badge-low',
  }[t.priority] || 'badge-medium';

  return `
    <div class="task-item ${isOverdue ? 'overdue' : ''} ${isCompleted ? 'completed-task' : ''} animate-fadeInUp"
         data-id="${t._id}">

      <div class="task-checkbox-col">
        <input type="checkbox" class="task-checkbox" id="chk-${t._id}"
          ${isCompleted ? 'checked' : ''}
          onchange="quickToggleTask('${t._id}', this.checked)" />
      </div>

      <div class="task-info">
        <div class="task-title">${escapeHtml(t.title)}</div>
        <div class="task-meta">
          <span class="badge ${statusBadgeClass}">${t.status}</span>
          <span class="badge ${priorityBadgeClass}">${t.priority}</span>
          ${t.assigned_to ? `
            <span class="task-meta-item">
              <i class="fas fa-user"></i> ${escapeHtml(t.assigned_to)}
            </span>` : ''}
          <span class="task-meta-item ${isOverdue ? 'text-danger' : ''}">
            <i class="fas fa-calendar${isOverdue ? '-xmark' : '-alt'}"></i>
            Due: ${formatDate(t.due_date)}
          </span>
        </div>
      </div>

      <div class="task-actions">
        <button class="btn btn-outline btn-sm" onclick="openEditTaskModal('${t._id}')" title="Edit task">
          <i class="fas fa-pen-to-square"></i>
        </button>
        <button class="btn btn-danger btn-sm" onclick="openDeleteTaskConfirm('${t._id}', '${escapeHtml(t.title)}')" title="Delete task">
          <i class="fas fa-trash"></i>
        </button>
      </div>
    </div>
  `;
}

// ─────────────────────────────────────────────
// QUICK TOGGLE TASK STATUS (checkbox)
// ─────────────────────────────────────────────
async function quickToggleTask(taskId, completed) {
  const newStatus = completed ? 'Completed' : 'Pending';
  const { data, ok } = await apiCall(`/tasks/${taskId}`, 'PUT', { status: newStatus, title: allTasks.find(t => t._id === taskId)?.title, due_date: allTasks.find(t => t._id === taskId)?.due_date });
  if (ok && data.success) {
    const idx = allTasks.findIndex(t => t._id === taskId);
    if (idx !== -1) allTasks[idx].status = newStatus;
    renderTasks();
    updateCompletionBar();
    showToast('success', 'Task updated', `Marked as ${newStatus}.`);
  } else {
    showToast('error', 'Error', data.message);
  }
}

// ─────────────────────────────────────────────
// COMPLETION BAR
// ─────────────────────────────────────────────
function updateCompletionBar() {
  const barContainer = document.getElementById('projectCompletionBar');
  const bar = document.getElementById('completionBar');
  const pctEl = document.getElementById('completionPct');

  if (!allTasks.length) {
    if (barContainer) barContainer.style.display = 'none';
    return;
  }

  const completed = allTasks.filter(t => t.status === 'Completed').length;
  const pct = Math.round((completed / allTasks.length) * 100);

  if (barContainer) barContainer.style.display = 'block';
  if (bar) bar.style.width = `${pct}%`;
  if (pctEl) pctEl.textContent = `${pct}%`;
}

// ─────────────────────────────────────────────
// FILTERS
// ─────────────────────────────────────────────
function initFilters() {
  document.getElementById('taskSearch')?.addEventListener('input', renderTasks);
  document.getElementById('filterStatus')?.addEventListener('change', renderTasks);
  document.getElementById('filterPriority')?.addEventListener('change', renderTasks);
}

// ─────────────────────────────────────────────
// CREATE / EDIT TASK MODAL
// ─────────────────────────────────────────────
function initTaskModal() {
  document.getElementById('openCreateTaskModal')?.addEventListener('click', openCreateTaskModal);
  document.getElementById('closeTaskModal')?.addEventListener('click', closeTaskModal);
  document.getElementById('cancelTaskModal')?.addEventListener('click', closeTaskModal);
  document.getElementById('taskModal')?.addEventListener('click', e => {
    if (e.target === e.currentTarget) closeTaskModal();
  });
  document.getElementById('saveTaskBtn')?.addEventListener('click', saveTask);
}

function openCreateTaskModal() {
  editingTaskId = null;
  document.getElementById('taskModalTitle').textContent = 'Add New Task';
  document.getElementById('taskForm').reset();
  document.getElementById('saveTaskBtn').querySelector('.btn-text').textContent = 'Add Task';

  // Pre-select current project if one is selected
  if (currentProjectId) {
    document.getElementById('taskProjectSelect').value = currentProjectId;
  }

  clearFormErrors(document.getElementById('taskForm'));
  document.getElementById('taskModal').classList.add('active');
}

function openEditTaskModal(id) {
  const task = allTasks.find(t => t._id === id);
  if (!task) return;

  editingTaskId = id;
  document.getElementById('taskModalTitle').textContent = 'Edit Task';
  document.getElementById('saveTaskBtn').querySelector('.btn-text').textContent = 'Save Changes';

  document.getElementById('taskProjectSelect').value = task.project_id?._id || task.project_id || '';
  document.getElementById('taskTitle').value    = task.title || '';
  document.getElementById('taskDesc').value     = task.description || '';
  document.getElementById('assignedTo').value   = task.assigned_to || '';
  document.getElementById('dueDate').value      = toInputDate(task.due_date);
  document.getElementById('taskPriority').value = task.priority || 'Medium';
  document.getElementById('taskStatus').value   = task.status || 'Pending';

  clearFormErrors(document.getElementById('taskForm'));
  document.getElementById('taskModal').classList.add('active');
}

function closeTaskModal() {
  document.getElementById('taskModal').classList.remove('active');
  editingTaskId = null;
}

async function saveTask() {
  const projectId  = document.getElementById('taskProjectSelect').value;
  const title      = document.getElementById('taskTitle').value.trim();
  const description = document.getElementById('taskDesc').value.trim();
  const assignedTo = document.getElementById('assignedTo').value.trim();
  const dueDate    = document.getElementById('dueDate').value;
  const priority   = document.getElementById('taskPriority').value;
  const status     = document.getElementById('taskStatus').value;

  clearFormErrors(document.getElementById('taskForm'));
  let valid = true;
  if (!projectId) { showFieldError('taskProjectError'); valid = false; }
  if (!title)     { showFieldError('taskTitleError');   valid = false; }
  if (!dueDate)   { showFieldError('dueDateError');     valid = false; }
  if (!valid) return;

  const payload = { project_id: projectId, title, description, assigned_to: assignedTo, due_date: dueDate, priority, status };
  const btn = document.getElementById('saveTaskBtn');
  setButtonLoading(btn, true);

  let response;
  if (editingTaskId) {
    response = await apiCall(`/tasks/${editingTaskId}`, 'PUT', payload);
  } else {
    response = await apiCall('/tasks', 'POST', payload);
  }

  setButtonLoading(btn, false);
  const { data, ok } = response;

  if (ok && data.success) {
    showToast('success', editingTaskId ? 'Task updated!' : 'Task added!', data.message);
    closeTaskModal();
    // Reload if same project; otherwise update selector
    if (currentProjectId === projectId || currentProjectId === null) {
      if (projectId) await loadTasks(projectId);
    }
  } else {
    const msg = data.errors?.[0]?.msg || data.message || 'Something went wrong.';
    showToast('error', 'Error', msg);
  }
}

// ─────────────────────────────────────────────
// DELETE TASK MODAL
// ─────────────────────────────────────────────
function initDeleteTaskModal() {
  document.getElementById('closeDeleteTaskModal')?.addEventListener('click', closeDeleteTaskModal);
  document.getElementById('cancelDeleteTask')?.addEventListener('click', closeDeleteTaskModal);
  document.getElementById('deleteTaskModal')?.addEventListener('click', e => {
    if (e.target === e.currentTarget) closeDeleteTaskModal();
  });
  document.getElementById('confirmDeleteTask')?.addEventListener('click', confirmDeleteTask);
}

function openDeleteTaskConfirm(id, name) {
  deletingTaskId = id;
  document.getElementById('deleteTaskName').textContent = name;
  document.getElementById('deleteTaskModal').classList.add('active');
}

function closeDeleteTaskModal() {
  document.getElementById('deleteTaskModal').classList.remove('active');
  deletingTaskId = null;
}

async function confirmDeleteTask() {
  if (!deletingTaskId) return;
  const btn = document.getElementById('confirmDeleteTask');
  setButtonLoading(btn, true);

  const { data, ok } = await apiCall(`/tasks/${deletingTaskId}`, 'DELETE');
  setButtonLoading(btn, false);

  if (ok && data.success) {
    showToast('success', 'Task deleted', 'The task has been permanently removed.');
    closeDeleteTaskModal();
    if (currentProjectId) await loadTasks(currentProjectId);
  } else {
    showToast('error', 'Delete failed', data.message);
    closeDeleteTaskModal();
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

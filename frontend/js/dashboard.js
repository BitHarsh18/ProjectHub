/**
 * js/dashboard.js
 * Dashboard page logic:
 * - Requires authentication
 * - Loads summary stats (projects, tasks, pending, completed)
 * - Renders recent projects list
 * - Renders recent activity feed
 */

// ─── Import shared utilities from auth.js (loaded before this script) ───
// All helpers (apiCall, getUser, showToast, etc.) are global from auth.js

document.addEventListener('DOMContentLoaded', async () => {
  // Guard: only accessible when logged in
  if (!requireAuth()) return;

  initSidebar();
  initLogout();
  populateSidebarUser();

  // Welcome message
  const user = getUser();
  const welcomeNameEl = document.getElementById('welcomeName');
  const welcomeDateEl = document.getElementById('welcomeDate');

  if (welcomeNameEl && user) {
    welcomeNameEl.textContent = user.full_name || 'User';
  }
  if (welcomeDateEl) {
    const now = new Date();
    welcomeDateEl.textContent = now.toLocaleDateString('en-US', {
      weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
    });
  }

  // Load dashboard data
  await Promise.all([loadStats(), loadRecentProjects()]);
});

// ─────────────────────────────────────────────
// LOAD STATS
// ─────────────────────────────────────────────
async function loadStats() {
  const { data: projData, ok: projOk } = await apiCall('/projects');
  if (!projOk) {
    showToast('error', 'Failed to load stats', projData.message);
    return;
  }

  const projects = projData.data || [];
  let totalTasks = 0, pendingTasks = 0, completedTasks = 0;

  // Aggregate task counts from project data
  for (const p of projects) {
    totalTasks     += p.totalTasks     || 0;
    completedTasks += p.completedTasks || 0;
  }
  pendingTasks = totalTasks - completedTasks;

  // Animate counter numbers
  animateCounter('statProjects',  projects.length);
  animateCounter('statTasks',     totalTasks);
  animateCounter('statPending',   pendingTasks);
  animateCounter('statCompleted', completedTasks);
}

/** Animate a number counting up from 0 */
function animateCounter(elId, target) {
  const el = document.getElementById(elId);
  if (!el) return;
  const duration = 800;
  const start = performance.now();
  function update(now) {
    const elapsed = now - start;
    const progress = Math.min(elapsed / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3); // ease-out cubic
    el.textContent = Math.floor(eased * target);
    if (progress < 1) requestAnimationFrame(update);
    else el.textContent = target;
  }
  requestAnimationFrame(update);
}

// ─────────────────────────────────────────────
// LOAD RECENT PROJECTS
// ─────────────────────────────────────────────
async function loadRecentProjects() {
  const listEl = document.getElementById('recentProjectsList');
  if (!listEl) return;

  const { data, ok } = await apiCall('/projects');

  if (!ok) {
    listEl.innerHTML = `<p style="color:var(--accent-danger);font-size:.875rem;padding:.5rem 0;">Failed to load projects.</p>`;
    return;
  }

  const projects = (data.data || []).slice(0, 5); // Show 5 most recent

  if (projects.length === 0) {
    listEl.innerHTML = `
      <div class="empty-state" style="padding:2rem 1rem;">
        <div class="empty-icon">📁</div>
        <h3>No projects yet</h3>
        <p>Create your first project to get started!</p>
        <a href="projects.html" class="btn btn-primary btn-sm">Create Project</a>
      </div>`;
    return;
  }

  listEl.innerHTML = projects.map(p => `
    <div class="activity-item animate-fadeInUp" style="padding:.75rem 0;border-bottom:1px solid rgba(255,255,255,0.04);">
      <div class="activity-dot ${statusDotClass(p.status)}"></div>
      <div class="activity-content">
        <div class="activity-text" style="font-weight:600;">
          <a href="tasks.html" style="color:var(--text-primary);text-decoration:none;"
             onmouseover="this.style.color='var(--accent-primary)'"
             onmouseout="this.style.color='var(--text-primary)'">
            ${escapeHtml(p.project_name)}
          </a>
        </div>
        <div style="display:flex;align-items:center;gap:.5rem;margin-top:.25rem;flex-wrap:wrap;">
          <span class="badge badge-${p.status.toLowerCase().replace(' ','-')}">${p.status}</span>
          <span class="activity-time"><i class="fas fa-tasks"></i> ${p.totalTasks} task${p.totalTasks !== 1 ? 's' : ''}</span>
          <span class="activity-time">${p.completionPercentage}% done</span>
        </div>
      </div>
    </div>
  `).join('');

  // Build activity feed from recent projects
  renderActivityFeed(projects);
}

// ─────────────────────────────────────────────
// ACTIVITY FEED
// ─────────────────────────────────────────────
function renderActivityFeed(projects) {
  const feedEl = document.getElementById('activityList');
  if (!feedEl) return;

  if (projects.length === 0) {
    feedEl.innerHTML = `<p style="color:var(--text-muted);font-size:.875rem;padding:1rem 0;text-align:center;">No activity yet.</p>`;
    return;
  }

  // Generate activity items from projects (most recent first)
  const activities = projects.flatMap(p => {
    const items = [];
    if (p.created_at) {
      items.push({
        type: 'project',
        text: `Project <strong>${escapeHtml(p.project_name)}</strong> was created`,
        time: p.created_at,
        dot: 'dot-info',
      });
    }
    if (p.completedTasks > 0) {
      items.push({
        type: 'task',
        text: `${p.completedTasks} task${p.completedTasks !== 1 ? 's' : ''} completed in <strong>${escapeHtml(p.project_name)}</strong>`,
        time: p.updated_at || p.created_at,
        dot: 'dot-success',
      });
    }
    return items;
  }).sort((a, b) => new Date(b.time) - new Date(a.time)).slice(0, 8);

  feedEl.innerHTML = activities.map(item => `
    <div class="activity-item animate-fadeInUp">
      <div class="activity-dot ${item.dot}"></div>
      <div class="activity-content">
        <div class="activity-text">${item.text}</div>
        <div class="activity-time">${timeAgo(item.time)}</div>
      </div>
    </div>
  `).join('');
}

// ─────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────
function statusDotClass(status) {
  const map = {
    'Active':    'dot-success',
    'Completed': 'dot-info',
    'On Hold':   'dot-warning',
  };
  return map[status] || '';
}

function escapeHtml(str) {
  if (!str) return '';
  return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
            .replace(/"/g,'&quot;').replace(/'/g,'&#39;');
}

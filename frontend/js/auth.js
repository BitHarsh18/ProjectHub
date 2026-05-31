/**
 * js/auth.js
 * Handles: Login form, Register form, Logout, and shared auth utilities.
 * Also contains: toast notifications, spinner, password toggle helpers.
 */

// ─────────────────────────────────────────────
// CONSTANTS
// ─────────────────────────────────────────────
const API_BASE = 'http://localhost:5000/api';

// ─────────────────────────────────────────────
// TOKEN HELPERS
// ─────────────────────────────────────────────

/** Save JWT token and user info to localStorage */
function saveAuthData(token, user) {
  localStorage.setItem('pmp_token', token);
  localStorage.setItem('pmp_user', JSON.stringify(user));
}

/** Get saved JWT token */
function getToken() {
  return localStorage.getItem('pmp_token');
}

/** Get saved user object */
function getUser() {
  const u = localStorage.getItem('pmp_user');
  return u ? JSON.parse(u) : null;
}

/** Clear all auth data */
function clearAuth() {
  localStorage.removeItem('pmp_token');
  localStorage.removeItem('pmp_user');
}

/** Redirect to login if not authenticated */
function requireAuth() {
  if (!getToken()) {
    window.location.href = 'index.html';
    return false;
  }
  return true;
}

/** Redirect to dashboard if already authenticated */
function redirectIfAuth() {
  if (getToken()) {
    window.location.href = 'dashboard.html';
  }
}

// ─────────────────────────────────────────────
// TOAST NOTIFICATIONS
// ─────────────────────────────────────────────

/**
 * Show a toast notification.
 * @param {string} type  - 'success' | 'error' | 'warning' | 'info'
 * @param {string} title - Short title
 * @param {string} msg   - Detail message
 * @param {number} duration - Auto-dismiss ms (default 4000)
 */
function showToast(type, title, msg, duration = 4000) {
  const container = document.getElementById('toastContainer');
  if (!container) return;

  const icons = {
    success: 'fa-circle-check',
    error:   'fa-circle-xmark',
    warning: 'fa-triangle-exclamation',
    info:    'fa-circle-info',
  };

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `
    <span class="toast-icon"><i class="fas ${icons[type] || icons.info}"></i></span>
    <div class="toast-content">
      <div class="toast-title">${title}</div>
      ${msg ? `<div class="toast-msg">${msg}</div>` : ''}
    </div>
    <button class="toast-dismiss"><i class="fas fa-times"></i></button>
  `;

  container.appendChild(toast);

  // Dismiss button
  toast.querySelector('.toast-dismiss').addEventListener('click', () => dismissToast(toast));

  // Auto-dismiss
  setTimeout(() => dismissToast(toast), duration);
}

function dismissToast(toast) {
  if (!toast || !toast.parentElement) return;
  toast.classList.add('toast-out');
  setTimeout(() => toast.remove(), 320);
}

// ─────────────────────────────────────────────
// SPINNER
// ─────────────────────────────────────────────
function showSpinner() {
  const el = document.getElementById('spinnerOverlay');
  if (el) el.classList.add('active');
}

function hideSpinner() {
  const el = document.getElementById('spinnerOverlay');
  if (el) el.classList.remove('active');
}

// ─────────────────────────────────────────────
// BUTTON LOADING STATE
// ─────────────────────────────────────────────
function setButtonLoading(btn, loading) {
  if (!btn) return;
  if (loading) {
    btn.classList.add('loading');
    btn.disabled = true;
  } else {
    btn.classList.remove('loading');
    btn.disabled = false;
  }
}

// ─────────────────────────────────────────────
// FORM VALIDATION HELPERS
// ─────────────────────────────────────────────

/** Show a field error */
function showFieldError(errorId, message) {
  const el = document.getElementById(errorId);
  if (!el) return;
  if (message) el.textContent = message;
  el.classList.add('visible');
}

/** Clear a field error */
function hideFieldError(errorId) {
  const el = document.getElementById(errorId);
  if (el) el.classList.remove('visible');
}

/** Clear all visible errors in a form */
function clearFormErrors(formEl) {
  formEl.querySelectorAll('.form-error.visible').forEach(el => el.classList.remove('visible'));
}

// ─────────────────────────────────────────────
// PASSWORD TOGGLE
// ─────────────────────────────────────────────
function setupPasswordToggle(toggleBtnId, inputId) {
  const btn = document.getElementById(toggleBtnId);
  const input = document.getElementById(inputId);
  if (!btn || !input) return;
  btn.addEventListener('click', () => {
    const visible = input.type === 'text';
    input.type = visible ? 'password' : 'text';
    btn.innerHTML = visible
      ? '<i class="fas fa-eye"></i>'
      : '<i class="fas fa-eye-slash"></i>';
  });
}

// ─────────────────────────────────────────────
// SIDEBAR — MOBILE TOGGLE (used on all pages)
// ─────────────────────────────────────────────
function initSidebar() {
  const hamburger = document.getElementById('hamburgerBtn');
  const sidebar   = document.getElementById('sidebar');
  const overlay   = document.getElementById('sidebarOverlay');
  const closeBtn  = document.getElementById('sidebarClose');

  function openSidebar() {
    sidebar?.classList.add('open');
    overlay?.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  function closeSidebar() {
    sidebar?.classList.remove('open');
    overlay?.classList.remove('active');
    document.body.style.overflow = '';
  }

  hamburger?.addEventListener('click', openSidebar);
  closeBtn?.addEventListener('click',  closeSidebar);
  overlay?.addEventListener('click',   closeSidebar);
}

// ─────────────────────────────────────────────
// SIDEBAR USER INFO
// ─────────────────────────────────────────────
function populateSidebarUser() {
  const user = getUser();
  if (!user) return;

  const avatarEl = document.getElementById('sidebarAvatar');
  const nameEl   = document.getElementById('sidebarUserName');
  const emailEl  = document.getElementById('sidebarUserEmail');

  if (avatarEl) avatarEl.textContent = (user.full_name || '?')[0].toUpperCase();
  if (nameEl)   nameEl.textContent   = user.full_name || 'User';
  if (emailEl)  emailEl.textContent  = user.email || '';
}

// ─────────────────────────────────────────────
// LOGOUT
// ─────────────────────────────────────────────
function initLogout() {
  const logoutBtn = document.getElementById('logoutBtn');
  logoutBtn?.addEventListener('click', async () => {
    try {
      await fetch(`${API_BASE}/auth/logout`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${getToken()}` },
      });
    } catch (_) { /* ignore errors */ }
    clearAuth();
    window.location.href = 'index.html';
  });
}

// ─────────────────────────────────────────────
// API FETCH WRAPPER
// ─────────────────────────────────────────────

/**
 * Make an authenticated API call.
 * Returns { data, ok, status }.
 */
async function apiCall(endpoint, method = 'GET', body = null) {
  const headers = { 'Content-Type': 'application/json' };
  const token = getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const options = { method, headers };
  if (body) options.body = JSON.stringify(body);

  try {
    const res = await fetch(`${API_BASE}${endpoint}`, options);
    const data = await res.json();
    return { data, ok: res.ok, status: res.status };
  } catch (err) {
    return {
      data: { success: false, message: 'Network error. Is the server running?' },
      ok: false,
      status: 0,
    };
  }
}

// ─────────────────────────────────────────────
// FORMAT DATE HELPER
// ─────────────────────────────────────────────
function formatDate(dateStr) {
  if (!dateStr) return 'N/A';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return formatDate(dateStr);
}

// ─────────────────────────────────────────────
// ── LOGIN PAGE ──
// ─────────────────────────────────────────────
const loginForm = document.getElementById('loginForm');
if (loginForm) {
  redirectIfAuth(); // Already logged in? Go to dashboard
  setupPasswordToggle('passwordToggle', 'password');

  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearFormErrors(loginForm);

    const email    = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const remember = document.getElementById('rememberMe').checked;

    let valid = true;

    // Client-side validation
    if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
      showFieldError('emailError');
      valid = false;
    }
    if (!password) {
      showFieldError('passwordError');
      valid = false;
    }
    if (!valid) return;

    const btn = document.getElementById('loginBtn');
    setButtonLoading(btn, true);

    const { data, ok } = await apiCall('/auth/login', 'POST', { email, password, rememberMe: remember });

    setButtonLoading(btn, false);

    if (ok && data.success) {
      saveAuthData(data.token, data.user);
      showToast('success', 'Login successful!', `Welcome back, ${data.user.full_name}!`);
      setTimeout(() => { window.location.href = 'dashboard.html'; }, 800);
    } else {
      showToast('error', 'Login failed', data.message || 'Invalid credentials.');
    }
  });
}

// ─────────────────────────────────────────────
// ── REGISTER PAGE ──
// ─────────────────────────────────────────────
const registerForm = document.getElementById('registerForm');
if (registerForm) {
  redirectIfAuth();
  setupPasswordToggle('passwordToggle', 'password');
  setupPasswordToggle('confirmToggle', 'confirmPassword');

  registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearFormErrors(registerForm);

    const fullName  = document.getElementById('fullName').value.trim();
    const email     = document.getElementById('email').value.trim();
    const password  = document.getElementById('password').value;
    const confirm   = document.getElementById('confirmPassword').value;

    let valid = true;

    if (!fullName || fullName.length < 2) {
      showFieldError('fullNameError');
      valid = false;
    }
    if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
      showFieldError('emailError');
      valid = false;
    }
    if (!password || password.length < 6) {
      showFieldError('passwordError');
      valid = false;
    }
    if (password !== confirm) {
      showFieldError('confirmPasswordError', 'Passwords do not match.');
      valid = false;
    }

    if (!valid) return;

    const btn = document.getElementById('registerBtn');
    setButtonLoading(btn, true);

    const { data, ok } = await apiCall('/auth/register', 'POST', {
      full_name: fullName,
      email,
      password,
    });

    setButtonLoading(btn, false);

    if (ok && data.success) {
      saveAuthData(data.token, data.user);
      showToast('success', 'Account created!', 'Taking you to your dashboard...');
      setTimeout(() => { window.location.href = 'dashboard.html'; }, 900);
    } else {
      showToast('error', 'Registration failed', data.message || 'Something went wrong.');
    }
  });
}

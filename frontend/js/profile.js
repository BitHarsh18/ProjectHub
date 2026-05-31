/**
 * js/profile.js
 * Profile page logic:
 * - Load and display user profile info
 * - Update name
 * - Change password (with old password verification)
 */

document.addEventListener('DOMContentLoaded', async () => {
  if (!requireAuth()) return;

  initSidebar();
  initLogout();
  populateSidebarUser();

  // Setup password toggles
  setupPasswordToggle('oldPassToggle',        'oldPassword');
  setupPasswordToggle('newPassToggle',        'newPassword');
  setupPasswordToggle('confirmNewPassToggle', 'confirmNewPassword');

  await loadProfile();
  initUpdateName();
  initUpdatePassword();
});

// ─────────────────────────────────────────────
// LOAD PROFILE
// ─────────────────────────────────────────────
async function loadProfile() {
  showSpinner();
  const { data, ok } = await apiCall('/user/profile');
  hideSpinner();

  if (!ok) {
    showToast('error', 'Failed to load profile', data.message);
    return;
  }

  const user = data.data;

  // Header card
  const avatarEl    = document.getElementById('profileAvatar');
  const nameEl      = document.getElementById('profileName');
  const emailEl     = document.getElementById('profileEmail');
  const joinedEl    = document.getElementById('profileJoined');
  const nameInputEl = document.getElementById('newFullName');

  if (avatarEl) avatarEl.textContent = (user.full_name || '?')[0].toUpperCase();
  if (nameEl)   nameEl.textContent   = user.full_name || 'User';
  if (emailEl)  emailEl.textContent  = user.email || '';
  if (joinedEl) joinedEl.innerHTML   = `<i class="fas fa-calendar-alt"></i> Joined ${formatDate(user.created_at)}`;
  if (nameInputEl) nameInputEl.value = user.full_name || '';

  // Keep localStorage in sync
  localStorage.setItem('pmp_user', JSON.stringify({
    id: user._id,
    full_name: user.full_name,
    email: user.email,
    created_at: user.created_at,
  }));
}

// ─────────────────────────────────────────────
// UPDATE NAME
// ─────────────────────────────────────────────
function initUpdateName() {
  const form = document.getElementById('updateNameForm');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearFormErrors(form);

    const full_name = document.getElementById('newFullName').value.trim();
    if (!full_name || full_name.length < 2) {
      showFieldError('nameError', 'Name must be at least 2 characters.');
      return;
    }

    const btn = document.getElementById('updateNameBtn');
    setButtonLoading(btn, true);

    const { data, ok } = await apiCall('/user/update', 'PUT', { full_name });
    setButtonLoading(btn, false);

    if (ok && data.success) {
      showToast('success', 'Name updated!', 'Your full name has been changed.');

      // Update the UI
      document.getElementById('profileName').textContent = data.data.full_name;
      document.getElementById('profileAvatar').textContent = (data.data.full_name || '?')[0].toUpperCase();
      document.getElementById('sidebarUserName').textContent = data.data.full_name;
      document.getElementById('sidebarAvatar').textContent   = (data.data.full_name || '?')[0].toUpperCase();

      // Update localStorage
      const user = getUser();
      if (user) {
        user.full_name = data.data.full_name;
        localStorage.setItem('pmp_user', JSON.stringify(user));
      }
    } else {
      const msg = data.errors?.[0]?.msg || data.message || 'Update failed.';
      showToast('error', 'Error', msg);
    }
  });
}

// ─────────────────────────────────────────────
// UPDATE PASSWORD
// ─────────────────────────────────────────────
function initUpdatePassword() {
  const form = document.getElementById('updatePasswordForm');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearFormErrors(form);

    const old_password     = document.getElementById('oldPassword').value;
    const new_password     = document.getElementById('newPassword').value;
    const confirm_password = document.getElementById('confirmNewPassword').value;

    let valid = true;
    if (!old_password) {
      showFieldError('oldPasswordError', 'Current password is required.');
      valid = false;
    }
    if (!new_password || new_password.length < 6) {
      showFieldError('newPasswordError', 'New password must be at least 6 characters.');
      valid = false;
    }
    if (new_password !== confirm_password) {
      showFieldError('confirmNewPasswordError', 'Passwords do not match.');
      valid = false;
    }
    if (!valid) return;

    const btn = document.getElementById('updatePasswordBtn');
    setButtonLoading(btn, true);

    const { data, ok } = await apiCall('/user/update', 'PUT', { old_password, new_password });
    setButtonLoading(btn, false);

    if (ok && data.success) {
      showToast('success', 'Password changed!', 'Your password has been updated successfully.');
      form.reset();
    } else {
      const msg = data.errors?.[0]?.msg || data.message || 'Password update failed.';
      showToast('error', 'Error', msg);
    }
  });
}

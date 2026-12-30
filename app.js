/* VaultNest App Controller */
(function () {
  'use strict';

  const EYE_ICON_SVG = VaultIcons.eye;
  const EYE_OFF_ICON_SVG = VaultIcons.eyeOff;

  function togglePasswordField(input, button) {
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    button.innerHTML = show ? EYE_OFF_ICON_SVG : EYE_ICON_SVG;
    button.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
    button.setAttribute('title', show ? 'Hide password' : 'Show password');
  }

  const CATEGORY_LABELS = {
    login: 'Login',
    bank: 'Bank',
    card: 'Card',
    note: 'Note'
  };

  const CATEGORY_FIELDS = {
    login: [
      { key: 'title', label: 'App / Website Name', type: 'text', placeholder: 'e.g. Gmail, Instagram', required: true },
      { key: 'username', label: 'Username / Email', type: 'text', placeholder: 'name@example.com' },
      { key: 'password', label: 'Password', type: 'password', secret: true, generate: true, placeholder: 'Enter or generate password' },
      { key: 'url', label: 'Website / App Link', type: 'text', placeholder: 'https://...' },
      { key: 'notes', label: 'Notes', type: 'textarea', placeholder: 'Recovery codes, 2FA hint, etc.' }
    ],
    bank: [
      { key: 'title', label: 'Bank Name', type: 'text', placeholder: 'e.g. HDFC, SBI, Chase', required: true },
      { key: 'holder', label: 'Account Holder Name', type: 'text', placeholder: 'Full name' },
      { key: 'customerId', label: 'Customer ID', type: 'text', numeric: true, placeholder: 'Customer ID' },
      { key: 'accountNo', label: 'Account Number', type: 'text', secret: true, numeric: true, placeholder: 'Account number' },
      { key: 'ifsc', label: 'IFSC / Routing / SWIFT', type: 'text', numeric: true, placeholder: 'e.g. HDFC0001234' },
      { key: 'branch', label: 'Branch', type: 'text', placeholder: 'Branch name or city' },
      { key: 'loginId', label: 'Net Banking ID', type: 'text', placeholder: 'Login ID' },
      { key: 'password', label: 'Net Banking Password', type: 'password', secret: true, generate: true, placeholder: 'Login password' },
      { key: 'notes', label: 'Notes', type: 'textarea', placeholder: 'Customer care, hints, etc.' }
    ],
    card: [
      { key: 'title', label: 'Card Label / Bank', type: 'text', placeholder: 'e.g. HDFC Visa Debit', required: true },
      { key: 'holder', label: 'Cardholder Name', type: 'text', placeholder: 'Name on card' },
      { key: 'cardNo', label: 'Card Number', type: 'text', secret: true, numeric: true, placeholder: 'XXXX XXXX XXXX XXXX' },
      { key: 'expiry', label: 'Expiry (MM/YY)', type: 'text', numeric: true, placeholder: '08/29' },
      { key: 'notes', label: 'Notes', type: 'textarea', placeholder: 'Billing date, limit, etc.' }
    ],
    note: [
      { key: 'title', label: 'Title', type: 'text', placeholder: 'e.g. Passport, PAN, Wi-Fi', required: true },
      { key: 'notes', label: 'Secure Note Content', type: 'textarea', secret: false, placeholder: 'Write sensitive details here...', required: true }
    ]
  };

  const CATEGORY_ICONS = {
    login: VaultIcons.login,
    bank: VaultIcons.bank,
    card: VaultIcons.card,
    note: VaultIcons.note
  };

  const APP_VERSION = '2.1.0';
  const MIN_NEW_PASSWORD_LENGTH = 8;
  const CLIPBOARD_CLEAR_MS = 30 * 1000;
  const BACKUP_REMINDER_DAYS = 7;
  const LEGACY_NO_PW_KEY = '__VISIRA_NO_MASTER_PASSWORD__';

  const FORBIDDEN_DATA_KEYS = ['cvv', 'pin', 'upiPin'];

  const state = {
    envelope: null,
    masterPassword: null,
    authMode: 'create', // 'create' | 'unlock' | 'migration' | 'unlocked'
    sessionId: 0,
    isChangingPassword: false,
    inFlightWrites: 0,
    lockPending: false,
    pendingLockReason: null,
    migrationVault: null,
    undoDelete: null,
    vault: { items: [] },
    filter: 'all',
    search: '',
    addCategory: 'login',
    activeItemId: null,
    autoLockSetting: '5',
    lastBackupAt: null,
    compactView: false,
    privacyBlur: false,
    linkedFileHandle: null,
    lastActivityAt: null,
    autoLockTimer: null,
    clipboardClearTimer: null,
    toastTimer: null,
    activeModalCancel: null
  };

  const $ = (id) => document.getElementById(id);

  function escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function resetPasswordInput(input, toggleBtn) {
    if (input) {
      input.value = '';
      input.type = 'password';
    }
    if (toggleBtn) {
      toggleBtn.innerHTML = VaultIcons.eye;
      toggleBtn.setAttribute('aria-label', 'Show password');
      toggleBtn.setAttribute('title', 'Show password');
    }
  }

  function isValidVaultPayload(payload) {
    if (!payload || typeof payload !== 'object' || !Array.isArray(payload.items)) {
      return false;
    }
    return payload.items.every((it) => it && typeof it === 'object');
  }

  function stripForbiddenFields(vault) {
    if (!vault || !Array.isArray(vault.items)) return false;
    let changed = false;
    vault.items.forEach((item) => {
      if (!item || !item.data || typeof item.data !== 'object') return;
      FORBIDDEN_DATA_KEYS.forEach((k) => {
        if (Object.prototype.hasOwnProperty.call(item.data, k)) {
          delete item.data[k];
          changed = true;
        }
      });
    });
    return changed;
  }

  function closeAllModals() {
    if (typeof state.activeModalCancel === 'function') {
      const cancel = state.activeModalCancel;
      state.activeModalCancel = null;
      cancel();
    }
    ['detail-modal', 'confirm-modal', 'disable-pw-modal', 'autolock-modal', 'export-docx-modal'].forEach((id) => {
      const el = $(id);
      if (el) el.classList.add('hidden');
    });
  }

  function showConfirm({ title = 'Confirm', message = '', confirmText = 'Confirm', cancelText = 'Cancel' }) {
    return new Promise((resolve) => {
      const modal = $('confirm-modal');
      const okBtn = $('confirm-ok-btn');
      const cancelBtn = $('confirm-cancel-btn');
      const backdrop = $('confirm-backdrop');

      $('confirm-title').textContent = title;
      $('confirm-message').textContent = message;
      okBtn.textContent = confirmText;
      cancelBtn.textContent = cancelText;
      modal.classList.remove('hidden');

      let settled = false;
      const cleanup = (result) => {
        if (settled) return;
        settled = true;
        if (state.activeModalCancel === onCancel) state.activeModalCancel = null;
        modal.classList.add('hidden');
        okBtn.removeEventListener('click', onOk);
        cancelBtn.removeEventListener('click', onCancel);
        backdrop.removeEventListener('click', onCancel);
        resolve(result);
      };

      const onOk = () => cleanup(true);
      const onCancel = () => cleanup(false);
      state.activeModalCancel = onCancel;

      okBtn.addEventListener('click', onOk);
      cancelBtn.addEventListener('click', onCancel);
      backdrop.addEventListener('click', onCancel);
    });
  }

  function promptBackupPassword(envelope) {
    return new Promise((resolve) => {
      const modal = $('disable-pw-modal');
      const form = $('disable-pw-form');
      const input = $('disable-pw-input');
      const toggleBtn = $('disable-pw-toggle');
      const errorEl = $('disable-pw-error');
      const okBtn = $('disable-pw-ok-btn');
      const cancelBtn = $('disable-pw-cancel-btn');
      const backdrop = $('disable-pw-backdrop');

      $('disable-pw-title').textContent = 'Decrypt Backup';
      $('disable-pw-message').textContent = 'Enter the master password for this backup file. Your current vault will not be changed unless decryption succeeds and you confirm.';
      okBtn.textContent = 'Verify';
      cancelBtn.textContent = 'Cancel';

      resetPasswordInput(input, toggleBtn);
      errorEl.textContent = '';
      errorEl.classList.add('hidden');
      modal.classList.remove('hidden');
      setTimeout(() => input.focus(), 50);

      let settled = false;
      const cleanup = (result) => {
        if (settled) return;
        settled = true;
        if (state.activeModalCancel === onCancel) state.activeModalCancel = null;
        modal.classList.add('hidden');
        okBtn.disabled = false;
        okBtn.textContent = 'Verify';
        resetPasswordInput(input, toggleBtn);
        form.removeEventListener('submit', onSubmit);
        toggleBtn.removeEventListener('click', onToggle);
        cancelBtn.removeEventListener('click', onCancel);
        backdrop.removeEventListener('click', onCancel);
        resolve(result);
      };

      const onToggle = () => togglePasswordField(input, toggleBtn);
      const onCancel = () => cleanup(null);
      const onSubmit = async (e) => {
        e.preventDefault();
        const entered = input.value;
        if (!entered) {
          errorEl.textContent = 'Please enter the backup password.';
          errorEl.classList.remove('hidden');
          return;
        }
        okBtn.disabled = true;
        okBtn.textContent = 'Verifying...';
        errorEl.classList.add('hidden');
        try {
          const decrypted = await VaultCrypto.decryptVault(envelope, entered);
          if (!isValidVaultPayload(decrypted)) {
            throw new Error('Invalid vault contents.');
          }
          cleanup({ password: entered, vault: decrypted });
        } catch (err) {
          errorEl.textContent = 'Wrong password or invalid backup file.';
          errorEl.classList.remove('hidden');
          okBtn.disabled = false;
          okBtn.textContent = 'Verify';
          input.select();
        }
      };

      state.activeModalCancel = onCancel;
      form.addEventListener('submit', onSubmit);
      toggleBtn.addEventListener('click', onToggle);
      cancelBtn.addEventListener('click', onCancel);
      backdrop.addEventListener('click', onCancel);
    });
  }

  function showToast(message, opts = {}) {
    const el = $('toast');
    const textEl = $('toast-text');
    const actionBtn = $('toast-action-btn');
    const duration = opts.duration || 2200;

    if (textEl) {
      textEl.textContent = message;
    } else {
      el.textContent = message;
    }

    if (actionBtn) {
      if (opts.actionText && typeof opts.onAction === 'function') {
        actionBtn.textContent = opts.actionText;
        actionBtn.classList.remove('hidden');
        actionBtn.onclick = () => {
          clearTimeout(state.toastTimer);
          actionBtn.onclick = null;
          actionBtn.classList.add('hidden');
          el.classList.add('hidden');
          opts.onAction();
        };
      } else {
        actionBtn.onclick = null;
        actionBtn.classList.add('hidden');
      }
    }

    el.classList.remove('hidden');
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => {
      el.classList.add('hidden');
      if (actionBtn) {
        actionBtn.onclick = null;
        actionBtn.classList.add('hidden');
      }
      if (typeof opts.onExpire === 'function') opts.onExpire();
    }, duration);
  }

  function makeId() {
    if (crypto.randomUUID) return crypto.randomUUID();
    return 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 9);
  }

  function maskValue(val) {
    const len = Math.max(6, Math.min(14, String(val).length));
    return '•'.repeat(len);
  }

  function scheduleAutoLockForRemaining() {
    clearTimeout(state.autoLockTimer);
    if (!state.masterPassword || state.authMode !== 'unlocked' || state.lockPending) return;
    if (state.autoLockSetting === 'exit') return;
    const mins = Number(state.autoLockSetting);
    if (!mins || mins <= 0 || !state.lastActivityAt) return;
    const limitMs = mins * 60 * 1000;
    const remainingMs = limitMs - (Date.now() - state.lastActivityAt);
    if (remainingMs <= 0) {
      lockVault('Vault auto-locked due to inactivity.');
      return;
    }
    state.autoLockTimer = setTimeout(() => {
      lockVault('Vault auto-locked due to inactivity.');
    }, remainingMs);
  }

  function resetAutoLockTimer() {
    clearTimeout(state.autoLockTimer);
    if (!state.masterPassword || state.authMode !== 'unlocked' || state.lockPending) return;
    state.lastActivityAt = Date.now();
    scheduleAutoLockForRemaining();
  }

  function checkAutoLockElapsed() {
    if (!state.masterPassword || state.authMode !== 'unlocked' || state.lockPending) return false;
    if (state.autoLockSetting === 'exit') return false;
    const mins = Number(state.autoLockSetting);
    if (!mins || mins <= 0 || !state.lastActivityAt) return false;
    const elapsed = Date.now() - state.lastActivityAt;
    const limitMs = mins * 60 * 1000;
    if (elapsed >= limitMs) {
      lockVault('Vault auto-locked due to inactivity.');
      return true;
    }
    // Resume: do NOT reset lastActivityAt; schedule only the remaining time
    scheduleAutoLockForRemaining();
    return false;
  }

  function handleAppExit() {
    if (
      state.autoLockSetting === 'exit' &&
      state.authMode === 'unlocked' &&
      state.masterPassword
    ) {
      lockVault();
    }
  }

  function updatePasswordStrength(pw) {
    const meter = $('pw-strength-meter');
    if (!meter) return;
    let score = 0;
    if (pw.length >= 6) score++;
    if (pw.length >= MIN_NEW_PASSWORD_LENGTH) score++;
    if (/[A-Z]/.test(pw) && /[0-9]/.test(pw)) score++;
    if (/[^A-Za-z0-9]/.test(pw) && pw.length >= MIN_NEW_PASSWORD_LENGTH) score++;
    meter.querySelectorAll('.pw-seg').forEach((seg, idx) => {
      seg.className = 'pw-seg' + (idx < score ? ` level-${score}` : '');
    });
  }

  function setAuthMode(mode) {
    state.authMode = mode;
    const title = document.querySelector('.brand-title');
    const subtitle = $('auth-subtitle');
    const confirmWrap = $('auth-confirm-wrap');
    const confirmInput = $('auth-password-confirm');
    const pwInput = $('auth-password');
    const submitLabel = $('auth-submit-label');
    const setupNote = $('auth-setup-note');
    const strengthMeter = $('pw-strength-meter');
    const importWrap = $('auth-import-wrap');
    const errorEl = $('auth-error');

    errorEl.classList.add('hidden');
    errorEl.textContent = '';

    if (mode === 'unlock') {
      if (title) title.textContent = 'Welcome to VaultNest';
      subtitle.textContent = 'Enter your master password to access your vault';
      pwInput.placeholder = 'Enter master password';
      pwInput.setAttribute('autocomplete', 'current-password');
      confirmWrap.classList.add('hidden');
      confirmInput.required = false;
      submitLabel.textContent = 'Unlock Vault';
      setupNote.classList.add('hidden');
      if (strengthMeter) strengthMeter.classList.add('hidden');
      if (importWrap) importWrap.classList.add('hidden');
    } else if (mode === 'migration') {
      if (title) title.textContent = 'Welcome to VaultNest';
      subtitle.textContent = 'Set a master password to protect your existing vault';
      pwInput.placeholder = `New master password (${MIN_NEW_PASSWORD_LENGTH}+ chars)`;
      pwInput.setAttribute('autocomplete', 'new-password');
      confirmWrap.classList.remove('hidden');
      confirmInput.required = true;
      submitLabel.textContent = 'Set Master Password';
      setupNote.classList.remove('hidden');
      if (importWrap) importWrap.classList.add('hidden');
      if (strengthMeter) {
        strengthMeter.classList.remove('hidden');
        updatePasswordStrength('');
      }
    } else {
      if (title) title.textContent = 'Welcome to VaultNest';
      subtitle.textContent = 'Create your master password';
      pwInput.placeholder = `Create master password (${MIN_NEW_PASSWORD_LENGTH}+ chars)`;
      pwInput.setAttribute('autocomplete', 'new-password');
      confirmWrap.classList.remove('hidden');
      confirmInput.required = true;
      submitLabel.textContent = 'Create Vault';
      setupNote.classList.remove('hidden');
      if (importWrap) importWrap.classList.remove('hidden');
      if (strengthMeter) {
        strengthMeter.classList.remove('hidden');
        updatePasswordStrength('');
      }
    }
  }

  function showAuthError(msg) {
    const el = $('auth-error');
    el.textContent = msg;
    el.classList.remove('hidden');
  }

  async function runWrite(fn) {
    state.inFlightWrites += 1;
    try {
      return await fn();
    } finally {
      state.inFlightWrites = Math.max(0, state.inFlightWrites - 1);
      if (state.inFlightWrites === 0 && state.lockPending) {
        const reason = state.pendingLockReason;
        state.lockPending = false;
        state.pendingLockReason = null;
        finalizeLock(reason);
      }
    }
  }

  async function persistVault() {
    if (state.authMode !== 'unlocked' || !state.masterPassword) {
      throw new Error('Vault is locked.');
    }
    const sessionId = state.sessionId;
    const password = state.masterPassword;
    const envelope = await VaultCrypto.encryptVault(state.vault, password);
    if (state.authMode !== 'unlocked' || state.sessionId !== sessionId) {
      throw new Error('Vault session changed.');
    }
    await VaultStorage.saveEnvelope(envelope);
    if (state.authMode !== 'unlocked' || state.sessionId !== sessionId) {
      return;
    }
    state.envelope = envelope;
    // Mirror encrypted save directly to linked local .vault file (if configured)
    if (state.linkedFileHandle) {
      const res = await VaultStorage.writeEnvelopeToHandle(state.linkedFileHandle, envelope);
      if (!res.ok && !state.lockPending) {
        if (res.reason === 'permission') {
          showToast('Linked file needs permission — re-link in Settings.');
        } else {
          showToast('Saved locally, but could not write linked .vault file.');
        }
      }
    }
    if (!state.lockPending) {
      updateStats();
    }
  }

  function saveMetaState() {
    return VaultStorage.saveMeta({
      autoLockSetting: state.autoLockSetting,
      masterPasswordEnabled: true,
      lastBackupAt: state.lastBackupAt,
      compactView: state.compactView,
      privacyBlur: state.privacyBlur
    });
  }

  function syncPrivacyBlurUI() {
    const btn = $('privacy-blur-btn');
    const pill = $('privacy-blur-status');
    if (btn) btn.setAttribute('aria-pressed', state.privacyBlur ? 'true' : 'false');
    if (pill) {
      pill.textContent = state.privacyBlur ? 'On' : 'Off';
      pill.classList.toggle('on', Boolean(state.privacyBlur));
    }
  }

  function showPrivacyCurtain() {
    if (!state.privacyBlur || state.authMode !== 'unlocked' || state.lockPending) return;
    if (state.autoLockSetting === 'exit') return;
    const curtain = $('privacy-curtain');
    if (curtain) curtain.classList.remove('hidden');
  }

  function hidePrivacyCurtain() {
    const curtain = $('privacy-curtain');
    if (curtain) curtain.classList.add('hidden');
  }

  function syncLinkedFileUI() {
    const supported = VaultStorage.supportsFileSystemAccess();
    const row = $('linked-file-row');
    const nameEl = $('linked-file-name');
    const linkBtn = $('link-file-btn');
    const unlinkBtn = $('unlink-file-btn');
    if (!supported) {
      if (row) row.classList.add('hidden');
      if (linkBtn) linkBtn.classList.add('hidden');
      if (unlinkBtn) unlinkBtn.classList.add('hidden');
      return;
    }
    if (row) row.classList.remove('hidden');
    if (state.linkedFileHandle) {
      if (nameEl) nameEl.textContent = state.linkedFileHandle.name || 'Linked .vault';
      if (linkBtn) {
        linkBtn.textContent = 'Change';
        linkBtn.classList.remove('hidden');
      }
      if (unlinkBtn) unlinkBtn.classList.remove('hidden');
    } else {
      if (nameEl) nameEl.textContent = 'Not linked';
      if (linkBtn) {
        linkBtn.textContent = 'Link';
        linkBtn.classList.remove('hidden');
      }
      if (unlinkBtn) unlinkBtn.classList.add('hidden');
    }
  }

  function syncCompactViewUI() {
    const listEl = $('vault-list');
    const btn = $('compact-toggle-btn');
    const label = $('compact-toggle-label');
    if (listEl) listEl.classList.toggle('compact', Boolean(state.compactView));
    if (btn) {
      btn.classList.toggle('active', Boolean(state.compactView));
      btn.setAttribute('aria-pressed', state.compactView ? 'true' : 'false');
    }
    if (label) label.textContent = state.compactView ? 'Normal' : 'Compact';
  }

  function updateBackupReminderDot() {
    const dot = $('backup-reminder-dot');
    if (!dot) return;
    if (!state.vault.items.length) {
      dot.classList.add('hidden');
      return;
    }
    const maxAgeMs = BACKUP_REMINDER_DAYS * 24 * 60 * 60 * 1000;
    const isStale = !state.lastBackupAt || (Date.now() - new Date(state.lastBackupAt).getTime()) > maxAgeMs;
    dot.classList.toggle('hidden', !isStale);
  }

  function formatDateTime24(value) {
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return '—';
    const pad = (n) => String(n).padStart(2, '0');
    return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}, ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  }

  function updateStats() {
    const versionEl = $('about-version');
    const authVersionEl = $('auth-version');
    const updatedEl = $('about-updated');
    const lastBackupEl = $('last-backup-time');
    if (versionEl) versionEl.textContent = `v${APP_VERSION}`;
    if (authVersionEl) authVersionEl.textContent = `v${APP_VERSION}`;
    if (updatedEl) {
      updatedEl.textContent = state.envelope?.updatedAt
        ? formatDateTime24(state.envelope.updatedAt)
        : 'Just now';
    }
    if (lastBackupEl) {
      lastBackupEl.textContent = state.lastBackupAt
        ? formatDateTime24(state.lastBackupAt)
        : 'Never';
    }
    updateBackupReminderDot();
  }

  function clearSensitiveDOM() {
    // Vault list & search
    state.search = '';
    state.filter = 'all';
    const searchInput = $('search-input');
    if (searchInput) searchInput.value = '';
    const searchClear = $('search-clear-btn');
    if (searchClear) searchClear.classList.add('hidden');
    document.querySelectorAll('#tab-vault .chip').forEach((c) => {
      c.classList.toggle('active', c.dataset.filter === 'all');
    });
    const vaultList = $('vault-list');
    if (vaultList) vaultList.innerHTML = '';
    const vaultCount = $('vault-count');
    if (vaultCount) vaultCount.textContent = '0 items';

    // Detail modal contents
    state.activeItemId = null;
    const detailIcon = $('detail-icon');
    if (detailIcon) detailIcon.innerHTML = '';
    const detailTitle = $('detail-title');
    if (detailTitle) detailTitle.textContent = '';
    const detailBadge = $('detail-badge');
    if (detailBadge) detailBadge.textContent = '';
    const detailFields = $('detail-fields');
    if (detailFields) {
      detailFields.innerHTML = '';
      detailFields.classList.remove('hidden');
    }
    const prevVc = $('detail-virtual-card');
    if (prevVc) prevVc.remove();

    // Add / Edit form & custom fields
    const editId = $('edit-item-id');
    if (editId) editId.value = '';
    const formHeading = $('form-heading');
    if (formHeading) formHeading.textContent = 'Add new item';
    const saveBtn = $('save-item-btn');
    if (saveBtn) saveBtn.textContent = 'Save to Vault';
    const cancelEdit = $('cancel-edit-btn');
    if (cancelEdit) cancelEdit.classList.add('hidden');
    const dynFields = $('dynamic-fields');
    if (dynFields) dynFields.innerHTML = '';
    const notesSlot = $('notes-field-slot');
    if (notesSlot) notesSlot.innerHTML = '';
    const customList = $('custom-fields-list');
    if (customList) customList.innerHTML = '';
    const cfDatalist = $('suggest-custom-labels');
    if (cfDatalist) cfDatalist.innerHTML = '';

    // All password inputs across auth, settings, and modals
    resetPasswordInput($('auth-password'), $('auth-toggle-pw'));
    resetPasswordInput($('auth-password-confirm'), $('auth-toggle-pw-confirm'));
    resetPasswordInput($('current-master-pw'), $('current-pw-toggle'));
    resetPasswordInput($('new-master-pw'), $('new-pw-toggle'));
    resetPasswordInput($('new-master-pw-confirm'), $('confirm-new-pw-toggle'));
    resetPasswordInput($('disable-pw-input'), $('disable-pw-toggle'));
    resetPasswordInput($('export-docx-pw'), $('export-docx-toggle-1'));
    resetPasswordInput($('export-docx-pw-confirm'), $('export-docx-toggle-2'));

    const changePwErr = $('change-pw-error');
    if (changePwErr) {
      changePwErr.textContent = '';
      changePwErr.classList.add('hidden');
    }
    const changePwForm = $('change-pw-form');
    if (changePwForm) changePwForm.classList.add('hidden');
    const toggleChangePwBtn = $('toggle-change-pw-btn');
    if (toggleChangePwBtn) toggleChangePwBtn.setAttribute('aria-expanded', 'false');
    const aboutUpdated = $('about-updated');
    if (aboutUpdated) aboutUpdated.textContent = '—';
    // Clear any pending undo delete snapshot on lock
    state.undoDelete = null;
    clearTimeout(state.toastTimer);
    const toastAction = $('toast-action-btn');
    if (toastAction) {
      toastAction.onclick = null;
      toastAction.classList.add('hidden');
    }
    const toastEl = $('toast');
    if (toastEl) toastEl.classList.add('hidden');
    hidePrivacyCurtain();
  }

  function unlockUI() {
    state.sessionId += 1;
    state.authMode = 'unlocked';
    state.isChangingPassword = false;
    state.lockPending = false;
    state.pendingLockReason = null;
    state.migrationVault = null;
    hidePrivacyCurtain();
    // Request persistent storage silently so browsers don't auto-evict IndexedDB
    if (navigator.storage && typeof navigator.storage.persist === 'function') {
      navigator.storage.persist().catch(() => {});
    }
    const submitBtn = $('auth-submit-btn');
    if (submitBtn) submitBtn.disabled = false;
    const lockBtn = $('header-lock-btn');
    if (lockBtn) lockBtn.disabled = false;
    $('auth-screen').classList.add('hidden');
    $('app-shell').classList.remove('hidden');
    resetPasswordInput($('auth-password'), $('auth-toggle-pw'));
    resetPasswordInput($('auth-password-confirm'), $('auth-toggle-pw-confirm'));
    renderFormFields(state.addCategory, {});
    switchTab('vault');
    renderVaultList();
    updateStats();
    resetAutoLockTimer();
  }

  function finalizeLock(reason) {
    state.sessionId += 1;
    clearTimeout(state.autoLockTimer);
    state.lastActivityAt = null;
    state.masterPassword = null;
    state.isChangingPassword = false;
    state.lockPending = false;
    state.pendingLockReason = null;
    state.vault = { items: [] };
    closeAllModals();
    clearSensitiveDOM();
    $('app-shell').classList.add('hidden');
    $('auth-screen').classList.remove('hidden');
    const submitBtn = $('auth-submit-btn');
    if (submitBtn) submitBtn.disabled = false;
    setAuthMode(state.migrationVault ? 'migration' : (state.envelope ? 'unlock' : 'create'));
    if (reason) showToast(reason);
  }

  function lockVault(reason) {
    if (state.inFlightWrites > 0) {
      // Hide the app screen immediately, keep session alive so the write finishes cleanly
      clearTimeout(state.autoLockTimer);
      state.lockPending = true;
      if (reason) state.pendingLockReason = reason;
      closeAllModals();
      $('app-shell').classList.add('hidden');
      $('auth-screen').classList.remove('hidden');
      setAuthMode(state.envelope ? 'unlock' : 'create');
      const submitBtn = $('auth-submit-btn');
      if (submitBtn) submitBtn.disabled = true;
      state.authMode = 'unlocked'; // keep session open until the write finishes
      return;
    }
    finalizeLock(reason);
  }

  function switchTab(tabName) {
    document.querySelectorAll('.tab-panel').forEach((panel) => {
      panel.classList.toggle('active', panel.id === `tab-${tabName}`);
    });
    document.querySelectorAll('.nav-tab').forEach((btn) => {
      const isActive = btn.dataset.tab === tabName;
      btn.classList.toggle('active', isActive);
      if (isActive) {
        btn.setAttribute('aria-current', 'page');
      } else {
        btn.removeAttribute('aria-current');
      }
    });
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function getCardExpiryStatus(expiryStr) {
    const m = String(expiryStr || '').trim().match(/^(\d{2})\/(\d{2})$/);
    if (!m) return null;
    const month = Number(m[1]);
    const year = 2000 + Number(m[2]);
    if (month < 1 || month > 12) return null;
    // Last millisecond of the expiry month
    const expDate = new Date(year, month, 0, 23, 59, 59, 999);
    const diffDays = (expDate.getTime() - Date.now()) / (24 * 60 * 60 * 1000);
    if (diffDays < 0) return 'expired';
    if (diffDays <= 60) return 'soon';
    return null;
  }

  function getSafeHttpUrl(rawUrl) {
    const trimmed = String(rawUrl || '').trim();
    if (!trimmed) return null;
    const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : (trimmed.includes('.') && !/\s/.test(trimmed) ? `https://${trimmed}` : '');
    if (!candidate) return null;
    try {
      const parsed = new URL(candidate);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return parsed.href;
      }
      return null;
    } catch (e) {
      return null;
    }
  }

  function getItemSubtitle(item) {
    const d = item.data || {};
    if (item.category === 'login') return d.username || d.url || 'Login details';
    if (item.category === 'bank') return d.holder || d.ifsc || 'Bank account';
    if (item.category === 'card') {
      const digits = String(d.cardNo || '').replace(/\s+/g, '');
      const last4 = digits.length >= 4 ? `•••• ${digits.slice(-4)}` : '';
      return [last4, d.expiry].filter(Boolean).join(' · ') || d.holder || 'Card details';
    }
    return 'Secure note';
  }

  function renderVaultList() {
    const listEl = $('vault-list');
    const q = state.search.trim().toLowerCase();

    const filtered = state.vault.items
      .filter((item) => state.filter === 'all' || item.category === state.filter)
      .filter((item) => {
        if (!q) return true;
        const d = item.data || {};
        const cardDigits = String(d.cardNo || '').replace(/\D+/g, '');
        const accDigits = String(d.accountNo || '').replace(/\D+/g, '');
        const last4Card = cardDigits.length >= 4 ? cardDigits.slice(-4) : '';
        const last4Acc = accDigits.length >= 4 ? accDigits.slice(-4) : '';
        const customLabels = (item.customFields || []).map((cf) => cf.label).join(' ');
        const haystack = [
          CATEGORY_LABELS[item.category],
          d.title,
          d.username,
          d.url,
          d.holder,
          d.customerId,
          d.ifsc,
          d.branch,
          d.loginId,
          d.notes,
          last4Card,
          last4Acc,
          customLabels
        ].join(' ').toLowerCase();
        return haystack.includes(q);
      })
      .sort((a, b) => {
        const pinDiff = (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0);
        if (pinDiff !== 0) return pinDiff;
        const titleA = String(a.data?.title || 'Untitled').trim();
        const titleB = String(b.data?.title || 'Untitled').trim();
        return titleA.localeCompare(titleB, undefined, { sensitivity: 'base', numeric: true });
      });

    $('vault-count').textContent = `${filtered.length} item${filtered.length === 1 ? '' : 's'}`;

    if (filtered.length === 0) {
      const hasItems = state.vault.items.length > 0;
      const emptyMsg = !hasItems
        ? 'Tap <strong>Add</strong> to save your first password, bank account, card, or note.'
        : 'No matching items found. Try another search or category.';
      listEl.innerHTML = `
        <div class="empty-state">
          <h3>${!hasItems ? 'Your nest is empty' : 'No matches'}</h3>
          <p>${emptyMsg}</p>
          ${!hasItems
            ? '<button type="button" class="btn btn-primary" id="empty-add-btn">Add First Item</button>'
            : '<button type="button" class="btn btn-dark" id="clear-filters-btn">Clear filters</button>'}
        </div>
      `;
      const addBtn = $('empty-add-btn');
      if (addBtn) addBtn.addEventListener('click', () => {
        resetItemForm('login');
        switchTab('add');
      });
      const clearBtn = $('clear-filters-btn');
      if (clearBtn) clearBtn.addEventListener('click', () => {
        state.search = '';
        state.filter = 'all';
        $('search-input').value = '';
        $('search-clear-btn').classList.add('hidden');
        document.querySelectorAll('#tab-vault .chip').forEach((c) => {
          c.classList.toggle('active', c.dataset.filter === 'all');
        });
        renderVaultList();
      });
      return;
    }

    listEl.innerHTML = filtered.map((item) => {
      const expStatus = item.category === 'card' ? getCardExpiryStatus(item.data?.expiry) : null;
      const expBadge = expStatus === 'expired'
        ? '<span class="expiry-pill">Expired</span>'
        : (expStatus === 'soon' ? '<span class="expiry-pill">Expiring soon</span>' : '');
      return `
      <button type="button" class="vault-item" data-id="${escapeHtml(item.id)}" data-cat="${escapeHtml(item.category)}">
        <span class="item-icon" aria-hidden="true">${CATEGORY_ICONS[item.category] || CATEGORY_ICONS.note}</span>
        <span class="item-info">
          <span class="item-title-row">
            <span class="item-title">${escapeHtml(item.data?.title || 'Untitled')}</span>
            ${item.pinned ? `<span class="pin-indicator" title="Pinned">${VaultIcons.starFilled}</span>` : ''}
            ${expBadge}
          </span>
          <span class="item-sub ${item.category === 'card' ? 'num' : ''}" style="display:block">${escapeHtml(getItemSubtitle(item))}</span>
        </span>
      </button>
    `;
    }).join('');

    listEl.querySelectorAll('.vault-item').forEach((btn) => {
      btn.addEventListener('click', () => openDetailModal(btn.dataset.id));
    });
  }

  const SUGGESTABLE_KEYS = new Set([
    'title', 'username', 'url', 'holder', 'customerId', 'ifsc', 'branch', 'loginId'
  ]);

  function getUniqueSuggestions(category, key) {
    const seen = new Set();
    const out = [];
    for (const item of state.vault.items) {
      if (!item || !item.data) continue;
      // Match same category for title, or across all items for shared fields like holder/username
      if (key === 'title' && item.category !== category) continue;
      const val = String(item.data[key] || '').trim();
      if (!val) continue;
      const norm = val.toLowerCase();
      if (!seen.has(norm)) {
        seen.add(norm);
        out.push(val);
      }
    }
    return out.sort((a, b) => a.localeCompare(b));
  }

  function getUniqueCustomFieldLabels() {
    const seen = new Set();
    const out = [];
    for (const item of state.vault.items) {
      for (const cf of (item.customFields || [])) {
        const val = String(cf.label || '').trim();
        if (!val) continue;
        const norm = val.toLowerCase();
        if (!seen.has(norm)) {
          seen.add(norm);
          out.push(val);
        }
      }
    }
    return out.sort((a, b) => a.localeCompare(b));
  }

  function buildDatalistHtml(listId, suggestions) {
    if (!suggestions.length) return '';
    return `<datalist id="${listId}">${suggestions.map((s) => `<option value="${escapeHtml(s)}"></option>`).join('')}</datalist>`;
  }

  function renderFieldMarkup(f, existingData, category) {
    const val = escapeHtml(existingData[f.key] || '');
    const req = f.required ? 'required' : '';
    const id = `field-${f.key}`;

    if (f.type === 'textarea') {
      return `
        <div class="field-group">
          <label class="field-label" for="${id}">${escapeHtml(f.label)}</label>
          <textarea id="${id}" name="${f.key}" placeholder="${escapeHtml(f.placeholder || '')}" ${req}>${val}</textarea>
        </div>
      `;
    }

    if (f.generate) {
      return `
        <div class="field-group">
          <label class="field-label" for="${id}">${escapeHtml(f.label)}</label>
          <div class="input-with-action">
            <input id="${id}" name="${f.key}" type="password" value="${val}" placeholder="${escapeHtml(f.placeholder || '')}" ${req} />
            <button type="button" class="icon-btn" data-toggle-for="${id}" aria-label="Toggle visibility" title="Show/Hide">${VaultIcons.eye}</button>
            <button type="button" class="icon-btn" data-gen-for="${id}" aria-label="Generate strong password" title="Generate">${VaultIcons.generate}</button>
          </div>
          <div id="item-pw-strength" class="pw-strength-meter" aria-hidden="true">
            <span class="pw-seg"></span>
            <span class="pw-seg"></span>
            <span class="pw-seg"></span>
            <span class="pw-seg"></span>
          </div>
          <p id="item-pw-reuse-warn" class="pw-reuse-warn hidden" role="status">This password is already used on another saved item.</p>
        </div>
      `;
    }

    if (f.type === 'password') {
      return `
        <div class="field-group">
          <label class="field-label" for="${id}">${escapeHtml(f.label)}</label>
          <div class="input-with-action">
            <input id="${id}" name="${f.key}" type="password" class="${f.numeric ? 'num' : ''}" value="${val}" placeholder="${escapeHtml(f.placeholder || '')}" ${req} />
            <button type="button" class="icon-btn" data-toggle-for="${id}" aria-label="Toggle visibility" title="Show/Hide">${VaultIcons.eye}</button>
          </div>
        </div>
      `;
    }

    const canSuggest = !f.secret && SUGGESTABLE_KEYS.has(f.key);
    const suggestions = canSuggest ? getUniqueSuggestions(category, f.key) : [];
    const listId = `suggest-${f.key}`;
    const listAttr = suggestions.length ? `list="${listId}"` : '';

    return `
      <div class="field-group">
        <label class="field-label" for="${id}">${escapeHtml(f.label)}</label>
        <input id="${id}" name="${f.key}" type="text" class="${f.numeric ? 'num' : ''}" value="${val}" placeholder="${escapeHtml(f.placeholder || '')}" ${listAttr} ${req} />
        ${buildDatalistHtml(listId, suggestions)}
      </div>
    `;
  }

  function renderFormFields(category, existingData = {}) {
    const container = $('dynamic-fields');
    const notesSlot = $('notes-field-slot');
    const fields = CATEGORY_FIELDS[category] || CATEGORY_FIELDS.login;

    const mainFields = fields.filter((f) => f.key !== 'notes');
    const notesField = fields.find((f) => f.key === 'notes');

    container.innerHTML = mainFields.map((f) => renderFieldMarkup(f, existingData, category)).join('');
    if (notesSlot) {
      notesSlot.innerHTML = notesField ? renderFieldMarkup(notesField, existingData, category) : '';
    }

    container.querySelectorAll('[data-toggle-for]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const input = $(btn.dataset.toggleFor);
        togglePasswordField(input, btn);
      });
    });

    const updateItemPasswordMeter = () => {
      const pwInput = $('field-password');
      const meter = $('item-pw-strength');
      const reuseWarn = $('item-pw-reuse-warn');
      if (!pwInput || !meter) return;
      const pw = pwInput.value;
      let score = 0;
      if (pw.length >= 6) score++;
      if (pw.length >= MIN_NEW_PASSWORD_LENGTH) score++;
      if (/[A-Z]/.test(pw) && /[0-9]/.test(pw)) score++;
      if (/[^A-Za-z0-9]/.test(pw) && pw.length >= MIN_NEW_PASSWORD_LENGTH) score++;
      meter.querySelectorAll('.pw-seg').forEach((seg, idx) => {
        seg.className = 'pw-seg' + (idx < score ? ` level-${score}` : '');
      });
      if (reuseWarn) {
        const editId = $('edit-item-id')?.value || '';
        const isReused = pw.length > 0 && state.vault.items.some(
          (item) => item.id !== editId && item.data && item.data.password === pw
        );
        reuseWarn.classList.toggle('hidden', !isReused);
      }
    };

    const formPwInput = $('field-password');
    if (formPwInput && $('item-pw-strength')) {
      formPwInput.addEventListener('input', updateItemPasswordMeter);
      updateItemPasswordMeter();
    }

    container.querySelectorAll('[data-gen-for]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const input = $(btn.dataset.genFor);
        input.value = VaultCrypto.generatePassword(16);
        input.type = 'text';
        updateItemPasswordMeter();
        showToast('Strong password generated');
      });
    });

    // Smart card number formatting: 4444 4444 4444 4444
    const cardInput = $('field-cardNo');
    if (cardInput) {
      cardInput.setAttribute('inputmode', 'numeric');
      cardInput.setAttribute('maxlength', '23');
      const formatCard = () => {
        const digits = cardInput.value.replace(/\D+/g, '').slice(0, 19);
        cardInput.value = digits.replace(/(\d{4})(?=\d)/g, '$1 ');
      };
      cardInput.addEventListener('input', formatCard);
      formatCard();
    }

    // Smart expiry formatting: automatically insert "/" after MM -> MM/YY
    const expiryInput = $('field-expiry');
    if (expiryInput) {
      expiryInput.setAttribute('inputmode', 'numeric');
      expiryInput.setAttribute('maxlength', '5');
      expiryInput.addEventListener('input', (e) => {
        const digits = expiryInput.value.replace(/\D+/g, '').slice(0, 4);
        const isDeleting = e.inputType && e.inputType.startsWith('delete');
        if (digits.length > 2) {
          expiryInput.value = `${digits.slice(0, 2)}/${digits.slice(2)}`;
        } else if (digits.length === 2 && !isDeleting) {
          expiryInput.value = `${digits}/`;
        } else {
          expiryInput.value = digits;
        }
      });
    }
  }

  function addCustomFieldRow(field = { label: '', value: '', secret: false }) {
    const list = $('custom-fields-list');
    const row = document.createElement('div');
    row.className = 'custom-field-row';
    const isSecret = Boolean(field.secret);
    row.dataset.secret = isSecret ? '1' : '0';

    const cfLabels = getUniqueCustomFieldLabels();
    let cfDatalist = $('suggest-custom-labels');
    if (!cfDatalist) {
      cfDatalist = document.createElement('datalist');
      cfDatalist.id = 'suggest-custom-labels';
      list.parentNode.appendChild(cfDatalist);
    }
    cfDatalist.innerHTML = cfLabels.map((l) => `<option value="${escapeHtml(l)}"></option>`).join('');

    row.innerHTML = `
      <div class="custom-field-top">
        <input type="text" class="cf-label" list="suggest-custom-labels" placeholder="Field name (e.g. MPIN, Nominee)" value="${escapeHtml(field.label || '')}" />
        <button type="button" class="secret-chip ${isSecret ? 'active' : ''}" title="Hide value in details">${isSecret ? 'Hidden' : 'Visible'}</button>
        <button type="button" class="remove-custom-btn" aria-label="Remove custom field" title="Remove">&times;</button>
      </div>
      <div class="custom-field-bottom">
        <input type="${isSecret ? 'password' : 'text'}" class="cf-value" placeholder="Value" value="${escapeHtml(field.value || '')}" />
      </div>
    `;

    const secretBtn = row.querySelector('.secret-chip');
    const valInput = row.querySelector('.cf-value');
    secretBtn.addEventListener('click', () => {
      const next = row.dataset.secret !== '1';
      row.dataset.secret = next ? '1' : '0';
      secretBtn.classList.toggle('active', next);
      secretBtn.textContent = next ? 'Hidden' : 'Visible';
      valInput.type = next ? 'password' : 'text';
    });

    row.querySelector('.remove-custom-btn').addEventListener('click', () => row.remove());
    list.appendChild(row);
  }

  function renderCustomFields(customFields = []) {
    const list = $('custom-fields-list');
    list.innerHTML = '';
    customFields.forEach((cf) => addCustomFieldRow(cf));
  }

  function collectCustomFields() {
    const rows = document.querySelectorAll('#custom-fields-list .custom-field-row');
    const out = [];
    rows.forEach((row) => {
      const label = row.querySelector('.cf-label').value.trim();
      const value = row.querySelector('.cf-value').value.trim();
      const secret = row.dataset.secret === '1';
      if (label || value) {
        out.push({ label: label || 'Custom', value, secret });
      }
    });
    return out;
  }

  function setAddCategory(cat, existingData = {}, existingCustom = []) {
    state.addCategory = cat;
    document.querySelectorAll('#category-picker .cat-tile').forEach((tile) => {
      tile.classList.toggle('active', tile.dataset.cat === cat);
    });
    renderFormFields(cat, existingData);
    renderCustomFields(existingCustom);
  }

  function resetItemForm(cat = state.addCategory) {
    $('edit-item-id').value = '';
    $('form-heading').textContent = 'Add new item';
    $('save-item-btn').textContent = 'Save to Vault';
    $('cancel-edit-btn').classList.add('hidden');
    setAddCategory(cat, {}, []);
  }

  async function copyText(text, isSecret = false) {
    try {
      await navigator.clipboard.writeText(text);
    } catch (err) {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }

    clearTimeout(state.clipboardClearTimer);
    if (isSecret) {
      showToast('Copied — clears in 30s');
      state.clipboardClearTimer = setTimeout(async () => {
        try {
          if (navigator.clipboard?.writeText) {
            await navigator.clipboard.writeText('');
          }
        } catch (e) {
          // Browser may block background clipboard writes
        }
      }, CLIPBOARD_CLEAR_MS);
    } else {
      showToast('Copied to clipboard');
    }
  }

  function buildDetailRowHtml(label, rawValue, isSecret, isNumeric, isUrl = false) {
    const raw = String(rawValue);
    const display = isSecret ? maskValue(raw) : raw;
    const safeHref = isUrl ? getSafeHttpUrl(raw) : null;
    const openLinkHtml = safeHref
      ? `<a class="mini-icon-btn" href="${escapeHtml(safeHref)}" target="_blank" rel="noopener noreferrer" aria-label="Open website" title="Open website">${VaultIcons.externalLink}</a>`
      : '';
    return `<div class="detail-row">
      <div class="detail-row-text">
        <div class="detail-key">${escapeHtml(label)}</div>
        <div class="detail-val ${isNumeric ? 'num' : ''}" data-raw="${escapeHtml(raw)}" data-secret="${isSecret ? '1' : '0'}" data-shown="0">${escapeHtml(display)}</div>
      </div>
      <div class="detail-actions">
        ${isSecret ? `<button type="button" class="mini-icon-btn" data-action="reveal" aria-label="Show value" title="Show">${VaultIcons.eye}</button>` : ''}
        ${openLinkHtml}
        <button type="button" class="mini-icon-btn" data-action="copy" aria-label="Copy" title="Copy">${VaultIcons.copy}</button>
      </div>
    </div>`;
  }

  function syncDetailPinButton(isPinned) {
    const pinBtn = $('detail-pin-btn');
    if (!pinBtn) return;
    pinBtn.classList.toggle('pinned', Boolean(isPinned));
    pinBtn.innerHTML = isPinned ? VaultIcons.starFilled : VaultIcons.star;
    pinBtn.setAttribute('aria-label', isPinned ? 'Unpin item' : 'Pin item');
    pinBtn.setAttribute('title', isPinned ? 'Unpin' : 'Pin to top');
  }

  function detectCardBrand(cardNo, title) {
    const t = String(title || '').toUpperCase();
    // Trust explicit network name in the card label first
    if (t.includes('RUPAY')) return 'RUPAY';
    if (t.includes('MASTERCARD') || t.includes('MASTER')) return 'MASTERCARD';
    if (t.includes('AMEX') || t.includes('AMERICAN EXPRESS')) return 'AMEX';
    if (t.includes('DISCOVER')) return 'DISCOVER';
    if (t.includes('VISA')) return 'VISA';

    // Otherwise infer from BIN prefix (RuPay before generic prefixes)
    const digits = String(cardNo || '').replace(/\D+/g, '');
    if (/^(508[5-9]|60|6521|6522|81|82|353|356)/.test(digits)) return 'RUPAY';
    if (/^4/.test(digits)) return 'VISA';
    if (/^(5[1-5]|222[1-9]|22[3-9]\d|2[3-6]\d{2}|27[01]\d|2720)/.test(digits)) return 'MASTERCARD';
    if (/^3[47]/.test(digits)) return 'AMEX';
    if (/^6(?:011|5)/.test(digits)) return 'DISCOVER';
    return 'CARD';
  }

  function formatMaskedCardNumber(cardNo) {
    const digits = String(cardNo || '').replace(/\D+/g, '');
    if (!digits) return '•••• •••• •••• ••••';
    const last4 = digits.slice(-4);
    return `•••• •••• •••• ${last4}`;
  }

  function formatSpacedCardNumber(cardNo) {
    const digits = String(cardNo || '').replace(/\D+/g, '');
    if (!digits) return '';
    return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
  }

  function openDetailModal(itemId) {
    const item = state.vault.items.find((i) => i.id === itemId);
    if (!item) return;

    state.activeItemId = itemId;
    const iconEl = $('detail-icon');
    if (iconEl) {
      iconEl.dataset.cat = item.category;
      iconEl.innerHTML = CATEGORY_ICONS[item.category] || CATEGORY_ICONS.note;
    }
    $('detail-badge').textContent = CATEGORY_LABELS[item.category] || 'Item';
    $('detail-title').textContent = item.data?.title || 'Untitled';
    syncDetailPinButton(Boolean(item.pinned));

    // Remove any previous virtual card preview before re-rendering
    const fieldsEl = $('detail-fields');
    const prevVc = $('detail-virtual-card');
    if (prevVc) prevVc.remove();

    const isCard = item.category === 'card';
    const cardData = item.data || {};
    const hasCardNo = isCard && String(cardData.cardNo || '').trim() !== '';

    if (isCard) {
      const bankLabel = escapeHtml(cardData.title || 'Card');
      const brandLabel = escapeHtml(detectCardBrand(cardData.cardNo, cardData.title));
      const maskedNo = escapeHtml(formatMaskedCardNumber(cardData.cardNo));
      const spacedNo = formatSpacedCardNumber(cardData.cardNo) || String(cardData.cardNo || '');
      const holder = escapeHtml(String(cardData.holder || 'CARDHOLDER').toUpperCase());
      const expiry = cardData.expiry ? `Expires ${escapeHtml(cardData.expiry)}` : '';
      const vcExpStatus = getCardExpiryStatus(cardData.expiry);
      const vcExpPill = vcExpStatus === 'expired'
        ? '<span class="vc-expiry-pill">Expired</span>'
        : (vcExpStatus === 'soon' ? '<span class="vc-expiry-pill">Expiring soon</span>' : '');

      const vcWrap = document.createElement('div');
      vcWrap.id = 'detail-virtual-card';
      vcWrap.innerHTML = `
        <div class="virtual-card">
          <div class="vc-top">
            <span class="vc-bank">${bankLabel}</span>
            <span class="vc-brand">${brandLabel}</span>
          </div>
          <div class="vc-number" id="vc-number-display">${maskedNo}</div>
          <div class="vc-bottom">
            <span class="vc-holder">${holder}</span>
            <span class="vc-expiry-wrap">${vcExpPill}<span class="vc-expiry">${expiry}</span></span>
          </div>
        </div>
        ${hasCardNo ? `
        <div class="vc-actions">
          <button type="button" id="vc-toggle-btn" class="btn btn-dark btn-with-icon">
            <span class="icon-inline" id="vc-toggle-icon">${VaultIcons.eye}</span>
            <span id="vc-toggle-label">Show number</span>
          </button>
          <button type="button" id="vc-copy-btn" class="btn btn-primary btn-with-icon">
            <span class="icon-inline" id="vc-copy-icon">${VaultIcons.copy}</span>
            <span id="vc-copy-label">Copy number</span>
          </button>
        </div>` : ''}
      `;
      fieldsEl.parentNode.insertBefore(vcWrap, fieldsEl);

      if (hasCardNo) {
        let shown = false;
        const numEl = $('vc-number-display');
        const toggleBtn = $('vc-toggle-btn');
        const copyBtn = $('vc-copy-btn');
        toggleBtn.addEventListener('click', () => {
          shown = !shown;
          numEl.textContent = shown ? spacedNo : formatMaskedCardNumber(cardData.cardNo);
          $('vc-toggle-icon').innerHTML = shown ? VaultIcons.eyeOff : VaultIcons.eye;
          $('vc-toggle-label').textContent = shown ? 'Hide number' : 'Show number';
        });
        copyBtn.addEventListener('click', async () => {
          await copyText(spacedNo, true);
          $('vc-copy-icon').innerHTML = VaultIcons.check;
          $('vc-copy-label').textContent = 'Copied!';
          setTimeout(() => {
            if ($('vc-copy-icon')) $('vc-copy-icon').innerHTML = VaultIcons.copy;
            if ($('vc-copy-label')) $('vc-copy-label').textContent = 'Copy number';
          }, 1200);
        });
      }
    }

    const fields = CATEGORY_FIELDS[item.category] || [];
    const skipKeys = isCard ? ['title', 'holder', 'cardNo', 'expiry'] : ['title'];
    const rows = fields
      .filter((f) => !skipKeys.includes(f.key) && String(item.data?.[f.key] || '').trim() !== '')
      .map((f) => buildDetailRowHtml(f.label, item.data[f.key], Boolean(f.secret), Boolean(f.numeric), f.key === 'url'));

    const customRows = (item.customFields || [])
      .filter((cf) => String(cf.value || '').trim() !== '')
      .map((cf) => buildDetailRowHtml(cf.label || 'Custom', cf.value, Boolean(cf.secret), false));

    const allRows = rows.concat(customRows);

    if (isCard && allRows.length === 0) {
      fieldsEl.innerHTML = '';
      fieldsEl.classList.add('hidden');
    } else {
      fieldsEl.classList.remove('hidden');
      fieldsEl.innerHTML = allRows.length
        ? allRows.join('')
        : '<div class="detail-row"><div class="detail-val">No additional fields saved.</div></div>';
    }

    $('detail-fields').querySelectorAll('.detail-row').forEach((row) => {
      const valEl = row.querySelector('.detail-val');
      if (!valEl) return;
      const revealBtn = row.querySelector('[data-action="reveal"]');
      const copyBtn = row.querySelector('[data-action="copy"]');

      if (revealBtn) {
        revealBtn.addEventListener('click', () => {
          const shown = valEl.dataset.shown === '1';
          valEl.textContent = shown ? maskValue(valEl.dataset.raw) : valEl.dataset.raw;
          valEl.dataset.shown = shown ? '0' : '1';
          revealBtn.innerHTML = shown ? VaultIcons.eye : VaultIcons.eyeOff;
          revealBtn.setAttribute('aria-label', shown ? 'Show value' : 'Hide value');
          revealBtn.setAttribute('title', shown ? 'Show' : 'Hide');
        });
      }
      if (copyBtn) {
        copyBtn.addEventListener('click', async () => {
          const isSecret = valEl.dataset.secret === '1';
          await copyText(valEl.dataset.raw, isSecret);
          copyBtn.innerHTML = VaultIcons.check;
          copyBtn.classList.add('copied');
          setTimeout(() => {
            copyBtn.innerHTML = VaultIcons.copy;
            copyBtn.classList.remove('copied');
          }, 1200);
        });
      }
    });

    $('detail-modal').classList.remove('hidden');
  }

  function closeDetailModal() {
    $('detail-modal').classList.add('hidden');
    state.activeItemId = null;
  }

  const AUTO_LOCK_LABELS = {
    exit: 'On Exit',
    '1': '1 minute',
    '5': '5 minutes',
    '15': '15 minutes',
    '0': 'Never'
  };

  function syncAutoLockUI() {
    const labelEl = $('autolock-value-label');
    if (labelEl) {
      labelEl.textContent = AUTO_LOCK_LABELS[state.autoLockSetting] || '5 minutes';
    }
    document.querySelectorAll('#autolock-options .option-item').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.val === state.autoLockSetting);
    });
  }

  function openAutoLockModal() {
    syncAutoLockUI();
    const modal = $('autolock-modal');
    if (modal) modal.classList.remove('hidden');
  }

  function closeAutoLockModal() {
    const modal = $('autolock-modal');
    if (modal) modal.classList.add('hidden');
  }

  async function init() {
    const canLinkFiles = VaultStorage.supportsFileSystemAccess();
    const [envelope, meta, linkedHandle] = await Promise.all([
      VaultStorage.loadEnvelope(),
      VaultStorage.loadMeta(),
      canLinkFiles ? VaultStorage.loadFileHandle().catch(() => null) : Promise.resolve(null)
    ]);
    state.envelope = envelope;
    if (meta && meta.autoLockSetting !== undefined) {
      state.autoLockSetting = String(meta.autoLockSetting);
    } else if (meta && typeof meta.autoLockMinutes === 'number') {
      state.autoLockSetting = String(meta.autoLockMinutes);
    }
    syncAutoLockUI();
    if (meta && typeof meta.masterPasswordEnabled === 'boolean') {
      state.masterPasswordEnabled = meta.masterPasswordEnabled;
    }
    if (meta && meta.lastBackupAt) {
      state.lastBackupAt = meta.lastBackupAt;
    }
    if (meta && typeof meta.compactView === 'boolean') {
      state.compactView = meta.compactView;
    }
    if (meta && typeof meta.privacyBlur === 'boolean') {
      state.privacyBlur = meta.privacyBlur;
    }
    syncCompactViewUI();
    syncPrivacyBlurUI();

    state.linkedFileHandle = linkedHandle || null;
    syncLinkedFileUI();

    // Legacy no-password migration: never display data until user sets an 8+ char master password
    let needsMigration = false;
    if (state.envelope && meta && meta.masterPasswordEnabled === false) {
      try {
        const decrypted = await VaultCrypto.decryptVault(state.envelope, LEGACY_NO_PW_KEY);
        if (isValidVaultPayload(decrypted)) {
          state.migrationVault = decrypted;
          needsMigration = true;
        }
      } catch (err) {
        // Not a legacy no-password vault; fall through to normal unlock
      }
    }

    setAuthMode(needsMigration ? 'migration' : (state.envelope ? 'unlock' : 'create'));
    if (needsMigration) {
      showToast('Please set a master password to secure your existing vault.');
    }

    // Register offline Service Worker
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }

    // Track activity for auto-lock
    ['click', 'keydown', 'touchstart', 'input'].forEach((evt) => {
      document.addEventListener(evt, resetAutoLockTimer, { passive: true });
    });

    // Lock immediately on hide for "On Exit", blur curtain on switch, or lock on resume if elapsed
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        handleAppExit();
        showPrivacyCurtain();
      } else if (document.visibilityState === 'visible') {
        const locked = checkAutoLockElapsed();
        if (!locked) hidePrivacyCurtain();
      }
    });
    window.addEventListener('blur', showPrivacyCurtain);
    window.addEventListener('pagehide', handleAppExit);
    window.addEventListener('focus', () => {
      const locked = checkAutoLockElapsed();
      if (!locked) hidePrivacyCurtain();
    });
    window.addEventListener('pageshow', () => {
      const locked = checkAutoLockElapsed();
      if (!locked) hidePrivacyCurtain();
    });

    // Auth password visibility toggles & live strength meter
    $('auth-password').addEventListener('input', (e) => {
      if (state.authMode === 'create' || state.authMode === 'migration') {
        updatePasswordStrength(e.target.value);
      }
    });
    $('auth-toggle-pw').addEventListener('click', () => {
      togglePasswordField($('auth-password'), $('auth-toggle-pw'));
    });
    const confirmToggleBtn = $('auth-toggle-pw-confirm');
    if (confirmToggleBtn) {
      confirmToggleBtn.addEventListener('click', () => {
        togglePasswordField($('auth-password-confirm'), confirmToggleBtn);
      });
    }

    // Auth submit (Create, Migration, or Unlock)
    $('auth-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const pw = $('auth-password').value;
      const confirmPw = $('auth-password-confirm').value;
      const submitBtn = $('auth-submit-btn');

      if (!pw) {
        showAuthError('Please enter your master password.');
        return;
      }

      if (state.authMode === 'create' || state.authMode === 'migration') {
        if (pw.length < MIN_NEW_PASSWORD_LENGTH) {
          showAuthError(`Master password must be at least ${MIN_NEW_PASSWORD_LENGTH} characters.`);
          return;
        }
        if (pw !== confirmPw) {
          showAuthError('Master passwords do not match.');
          return;
        }
      }

      submitBtn.disabled = true;
      const labelEl = $('auth-submit-label');
      const prevLabel = labelEl.textContent;
      labelEl.textContent = 'Working...';

      try {
        if (state.authMode === 'create') {
          const newVault = { items: [] };
          const envelope = await VaultCrypto.encryptVault(newVault, pw);
          await VaultStorage.saveEnvelope(envelope);
          state.envelope = envelope;
          state.masterPassword = pw;
          state.vault = newVault;
          await saveMetaState();
          showToast('VaultNest created!');
          unlockUI();
        } else if (state.authMode === 'migration') {
          const migratedVault = state.migrationVault || { items: [] };
          stripForbiddenFields(migratedVault);
          const envelope = await VaultCrypto.encryptVault(migratedVault, pw);
          await VaultStorage.saveEnvelope(envelope);
          state.envelope = envelope;
          state.masterPassword = pw;
          state.vault = migratedVault;
          await saveMetaState();
          showToast('Master password set! Your vault is now protected.');
          unlockUI();
        } else {
          const decrypted = await VaultCrypto.decryptVault(state.envelope, pw);
          if (!isValidVaultPayload(decrypted)) {
            throw new Error('Corrupt vault payload.');
          }
          const stripped = stripForbiddenFields(decrypted);
          if (stripped) {
            const cleanedEnvelope = await VaultCrypto.encryptVault(decrypted, pw);
            await VaultStorage.saveEnvelope(cleanedEnvelope);
            state.envelope = cleanedEnvelope;
          }
          state.masterPassword = pw;
          state.vault = decrypted;
          unlockUI();
        }
      } catch (err) {
        showAuthError('Wrong master password or invalid vault file.');
      } finally {
        submitBtn.disabled = false;
        labelEl.textContent = prevLabel;
      }
    });

    // Safe Import backup file handler: decrypt -> validate -> confirm before replacing
    const triggerImport = () => $('import-file-input').click();
    $('auth-import-btn').addEventListener('click', triggerImport);
    $('settings-import-btn').addEventListener('click', triggerImport);

    $('import-file-input').addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file) return;

      let candidateEnvelope;
      try {
        candidateEnvelope = await VaultStorage.readEnvelopeFile(file);
      } catch (err) {
        showToast(err.message || 'Invalid backup file.');
        return;
      }

      const verified = await promptBackupPassword(candidateEnvelope);
      if (!verified) return;

      if (state.envelope) {
        const ok = await showConfirm({
          title: 'Replace Current Vault?',
          message: `This backup is valid and contains ${verified.vault.items.length} item${verified.vault.items.length === 1 ? '' : 's'}. Replacing will overwrite your current local vault.`,
          confirmText: 'Replace Vault',
          cancelText: 'Cancel'
        });
        if (!ok) return;
      }

      const stripped = stripForbiddenFields(verified.vault);
      let envelopeToSave = candidateEnvelope;
      if (stripped) {
        envelopeToSave = await VaultCrypto.encryptVault(verified.vault, verified.password);
      }

      await VaultStorage.saveEnvelope(envelopeToSave);
      state.envelope = envelopeToSave;
      state.masterPassword = verified.password;
      state.vault = verified.vault;
      state.migrationVault = null;
      await saveMetaState();
      unlockUI();
      showToast(`Backup imported (${verified.vault.items.length} item${verified.vault.items.length === 1 ? '' : 's'})`);
    });

    // Header lock button
    $('header-lock-btn').addEventListener('click', () => lockVault('Vault locked'));

    // Bottom 3-tab navigation
    document.querySelectorAll('.nav-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tab = btn.dataset.tab;
        if (tab === 'add' && !$('edit-item-id').value) {
          resetItemForm(state.addCategory);
        }
        switchTab(tab);
      });
    });

    // Search
    $('search-input').addEventListener('input', (e) => {
      state.search = e.target.value;
      $('search-clear-btn').classList.toggle('hidden', !state.search);
      renderVaultList();
    });

    $('search-clear-btn').addEventListener('click', () => {
      state.search = '';
      $('search-input').value = '';
      $('search-clear-btn').classList.add('hidden');
      renderVaultList();
    });

    // Compact view toggle
    const compactBtn = $('compact-toggle-btn');
    if (compactBtn) {
      compactBtn.addEventListener('click', async () => {
        const prev = state.compactView;
        state.compactView = !prev;
        syncCompactViewUI();
        try {
          await saveMetaState();
        } catch (err) {
          state.compactView = prev;
          syncCompactViewUI();
          showToast('Could not save view preference.');
        }
      });
    }

    // Filter chips
    document.querySelectorAll('#tab-vault .chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        state.filter = chip.dataset.filter;
        document.querySelectorAll('#tab-vault .chip').forEach((c) => {
          c.classList.toggle('active', c === chip);
        });
        renderVaultList();
      });
    });

    // Category picker on Add tab
    document.querySelectorAll('#category-picker .cat-tile').forEach((tile) => {
      tile.addEventListener('click', () => {
        if ($('edit-item-id').value) return;
        setAddCategory(tile.dataset.cat, {});
      });
    });

    // Cancel edit
    $('cancel-edit-btn').addEventListener('click', () => {
      resetItemForm('login');
      switchTab('vault');
    });

    // Add custom field button
    $('add-custom-field-btn').addEventListener('click', () => {
      addCustomFieldRow({ label: '', value: '', secret: false });
    });

    // Save item (never drop write if locked mid-save; show error on failure)
    $('item-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      if (state.authMode !== 'unlocked' || !state.masterPassword || state.lockPending) return;
      const formData = new FormData(e.target);
      const data = {};
      for (const [k, v] of formData.entries()) {
        data[k] = String(v).trim();
      }
      if (!data.title) {
        showToast('Title is required');
        return;
      }

      const customFields = collectCustomFields();
      const editId = $('edit-item-id').value;
      const now = Date.now();
      const saveBtn = $('save-item-btn');
      const prevItems = state.vault.items.slice();
      const sessionId = state.sessionId;

      if (editId) {
        const idx = state.vault.items.findIndex((i) => i.id === editId);
        if (idx >= 0) {
          state.vault.items[idx] = {
            ...state.vault.items[idx],
            data,
            customFields,
            updatedAt: now
          };
        }
      } else {
        state.vault.items.push({
          id: makeId(),
          category: state.addCategory,
          data,
          customFields,
          createdAt: now,
          updatedAt: now
        });
      }

      saveBtn.disabled = true;
      try {
        await runWrite(() => persistVault());
        if (state.authMode === 'unlocked' && state.sessionId === sessionId && !state.lockPending) {
          showToast(editId ? 'Item updated' : 'Saved to VaultNest');
          resetItemForm(state.addCategory);
          renderVaultList();
          switchTab('vault');
        }
      } catch (err) {
        state.vault.items = prevItems;
        showToast('Could not save item. Please try again.');
      } finally {
        saveBtn.disabled = false;
      }
    });

    // Detail modal actions
    $('detail-backdrop').addEventListener('click', closeDetailModal);
    $('detail-close-btn').addEventListener('click', closeDetailModal);

    $('detail-pin-btn').addEventListener('click', async () => {
      if (state.authMode !== 'unlocked' || !state.masterPassword || state.lockPending) return;
      const item = state.vault.items.find((i) => i.id === state.activeItemId);
      if (!item) return;
      const prevPinned = Boolean(item.pinned);
      const sessionId = state.sessionId;
      item.pinned = !prevPinned;
      syncDetailPinButton(item.pinned);
      try {
        await runWrite(() => persistVault());
        if (state.authMode === 'unlocked' && state.sessionId === sessionId && !state.lockPending) {
          renderVaultList();
          showToast(item.pinned ? 'Pinned to top' : 'Unpinned');
        }
      } catch (err) {
        item.pinned = prevPinned;
        if (state.authMode === 'unlocked' && state.sessionId === sessionId && !state.lockPending) {
          syncDetailPinButton(prevPinned);
        }
        showToast('Could not update pin status. Please try again.');
      }
    });

    $('detail-duplicate-btn').addEventListener('click', () => {
      if (state.authMode !== 'unlocked' || !state.masterPassword || state.lockPending) return;
      const item = state.vault.items.find((i) => i.id === state.activeItemId);
      if (!item) return;
      closeDetailModal();
      const baseTitle = String(item.data?.title || 'Untitled').trim();
      const dupData = { ...JSON.parse(JSON.stringify(item.data || {})), title: `${baseTitle} (Copy)` };
      const dupCustom = JSON.parse(JSON.stringify(item.customFields || []));
      $('edit-item-id').value = '';
      $('form-heading').textContent = `Duplicate ${CATEGORY_LABELS[item.category] || 'Item'}`;
      $('save-item-btn').textContent = 'Save to Vault';
      $('cancel-edit-btn').classList.remove('hidden');
      setAddCategory(item.category, dupData, dupCustom);
      switchTab('add');
    });

    $('detail-edit-btn').addEventListener('click', () => {
      const item = state.vault.items.find((i) => i.id === state.activeItemId);
      if (!item) return;
      closeDetailModal();
      $('edit-item-id').value = item.id;
      $('form-heading').textContent = `Edit ${CATEGORY_LABELS[item.category] || 'Item'}`;
      $('save-item-btn').textContent = 'Update Item';
      $('cancel-edit-btn').classList.remove('hidden');
      setAddCategory(item.category, item.data || {}, item.customFields || []);
      switchTab('add');
    });

    $('detail-delete-btn').addEventListener('click', async () => {
      if (!state.activeItemId || state.authMode !== 'unlocked' || state.lockPending) return;
      const itemIdx = state.vault.items.findIndex((i) => i.id === state.activeItemId);
      if (itemIdx < 0) return;
      const item = state.vault.items[itemIdx];
      const ok = await showConfirm({
        title: 'Delete Item?',
        message: `Remove "${item?.data?.title || 'this item'}" from VaultNest?`,
        confirmText: 'Delete',
        cancelText: 'Cancel'
      });
      if (!ok || state.authMode !== 'unlocked' || state.lockPending) return;
      const deletedCopy = JSON.parse(JSON.stringify(item));
      const prevItems = state.vault.items.slice();
      const sessionId = state.sessionId;
      state.vault.items = state.vault.items.filter((i) => i.id !== deletedCopy.id);
      try {
        await runWrite(() => persistVault());
        if (state.authMode === 'unlocked' && state.sessionId === sessionId && !state.lockPending) {
          closeDetailModal();
          renderVaultList();
          state.undoDelete = deletedCopy;
          showToast('Item deleted', {
            duration: 5000,
            actionText: 'Undo',
            onAction: async () => {
              if (state.authMode !== 'unlocked' || state.sessionId !== sessionId || state.lockPending || !state.undoDelete) return;
              const toRestore = state.undoDelete;
              state.undoDelete = null;
              const beforeRestore = state.vault.items.slice();
              state.vault.items.push(toRestore);
              try {
                await runWrite(() => persistVault());
                if (state.authMode === 'unlocked' && state.sessionId === sessionId && !state.lockPending) {
                  renderVaultList();
                  showToast('Item restored');
                }
              } catch (err) {
                state.vault.items = beforeRestore;
                showToast('Could not restore item. Please try again.');
              }
            },
            onExpire: () => {
              if (state.undoDelete && state.undoDelete.id === deletedCopy.id) {
                state.undoDelete = null;
              }
            }
          });
        }
      } catch (err) {
        state.vault.items = prevItems;
        showToast('Could not delete item. Please try again.');
      }
    });

  function promptVerifyCurrentPassword() {
    return new Promise((resolve) => {
      const modal = $('disable-pw-modal');
      const form = $('disable-pw-form');
      const input = $('disable-pw-input');
      const toggleBtn = $('disable-pw-toggle');
      const errorEl = $('disable-pw-error');
      const okBtn = $('disable-pw-ok-btn');
      const cancelBtn = $('disable-pw-cancel-btn');
      const backdrop = $('disable-pw-backdrop');
      const sessionId = state.sessionId;
      const expectedEnvelope = state.envelope;

      $('disable-pw-title').textContent = 'Verify Master Password';
      $('disable-pw-message').textContent = 'Enter your current master password before exporting a password-protected Word (.docx) document.';
      okBtn.textContent = 'Verify';
      cancelBtn.textContent = 'Cancel';

      resetPasswordInput(input, toggleBtn);
      errorEl.textContent = '';
      errorEl.classList.add('hidden');
      modal.classList.remove('hidden');
      setTimeout(() => input.focus(), 50);

      let settled = false;
      const cleanup = (verified) => {
        if (settled) return;
        settled = true;
        if (state.activeModalCancel === onCancel) state.activeModalCancel = null;
        modal.classList.add('hidden');
        okBtn.disabled = false;
        okBtn.textContent = 'Verify';
        resetPasswordInput(input, toggleBtn);
        form.removeEventListener('submit', onSubmit);
        toggleBtn.removeEventListener('click', onToggle);
        cancelBtn.removeEventListener('click', onCancel);
        backdrop.removeEventListener('click', onCancel);
        resolve(verified);
      };

      const onToggle = () => togglePasswordField(input, toggleBtn);
      const onCancel = () => cleanup(false);
      const onSubmit = async (e) => {
        e.preventDefault();
        const entered = input.value;
        if (!entered) {
          errorEl.textContent = 'Please enter your current master password.';
          errorEl.classList.remove('hidden');
          return;
        }
        okBtn.disabled = true;
        okBtn.textContent = 'Verifying...';
        errorEl.classList.add('hidden');
        try {
          if (state.authMode !== 'unlocked' || state.sessionId !== sessionId || state.lockPending) {
            cleanup(false);
            return;
          }
          if (entered !== state.masterPassword) {
            throw new Error('WRONG_PASSWORD');
          }
          await VaultCrypto.decryptVault(expectedEnvelope, entered);
          if (state.authMode !== 'unlocked' || state.sessionId !== sessionId || state.lockPending) {
            cleanup(false);
            return;
          }
          cleanup(true);
        } catch (err) {
          if (state.authMode !== 'unlocked' || state.sessionId !== sessionId || state.lockPending) {
            cleanup(false);
            return;
          }
          errorEl.textContent = 'Incorrect master password.';
          errorEl.classList.remove('hidden');
          okBtn.disabled = false;
          okBtn.textContent = 'Verify';
          input.select();
        }
      };

      state.activeModalCancel = onCancel;
      form.addEventListener('submit', onSubmit);
      toggleBtn.addEventListener('click', onToggle);
      cancelBtn.addEventListener('click', onCancel);
      backdrop.addEventListener('click', onCancel);
    });
  }

  function promptDocxPassword() {
    return new Promise((resolve) => {
      const modal = $('export-docx-modal');
      const form = $('export-docx-form');
      const pw1 = $('export-docx-pw');
      const pw2 = $('export-docx-pw-confirm');
      const t1 = $('export-docx-toggle-1');
      const t2 = $('export-docx-toggle-2');
      const err = $('export-docx-error');
      const cancelBtn = $('export-docx-cancel-btn');
      const backdrop = $('export-docx-backdrop');

      resetPasswordInput(pw1, t1);
      resetPasswordInput(pw2, t2);
      err.textContent = '';
      err.classList.add('hidden');
      modal.classList.remove('hidden');
      setTimeout(() => pw1.focus(), 50);

      let settled = false;
      const cleanup = (val) => {
        if (settled) return;
        settled = true;
        if (state.activeModalCancel === onCancel) state.activeModalCancel = null;
        modal.classList.add('hidden');
        resetPasswordInput(pw1, t1);
        resetPasswordInput(pw2, t2);
        form.removeEventListener('submit', onSubmit);
        t1.removeEventListener('click', onT1);
        t2.removeEventListener('click', onT2);
        cancelBtn.removeEventListener('click', onCancel);
        backdrop.removeEventListener('click', onCancel);
        resolve(val);
      };

      const onT1 = () => togglePasswordField(pw1, t1);
      const onT2 = () => togglePasswordField(pw2, t2);
      const onCancel = () => cleanup(null);
      const onSubmit = (e) => {
        e.preventDefault();
        if (pw1.value.length < MIN_NEW_PASSWORD_LENGTH) {
          err.textContent = `Password must be at least ${MIN_NEW_PASSWORD_LENGTH} characters.`;
          err.classList.remove('hidden');
          return;
        }
        if (pw1.value === state.masterPassword) {
          err.textContent = 'Please use a separate password different from your master password.';
          err.classList.remove('hidden');
          return;
        }
        if (pw1.value !== pw2.value) {
          err.textContent = 'Passwords do not match.';
          err.classList.remove('hidden');
          pw2.select();
          return;
        }
        cleanup(pw1.value);
      };

      state.activeModalCancel = onCancel;
      form.addEventListener('submit', onSubmit);
      t1.addEventListener('click', onT1);
      t2.addEventListener('click', onT2);
      cancelBtn.addEventListener('click', onCancel);
      backdrop.addEventListener('click', onCancel);
    });
  }

    // Export backup
    $('export-btn').addEventListener('click', async () => {
      if (!state.envelope) {
        showToast('Nothing to export yet');
        return;
      }
      VaultStorage.downloadEnvelopeFile(state.envelope);
      const prevBackup = state.lastBackupAt;
      state.lastBackupAt = new Date().toISOString();
      try {
        await saveMetaState();
        updateStats();
        showToast('Encrypted .vault exported');
      } catch (err) {
        state.lastBackupAt = prevBackup;
        showToast('Backup downloaded, but could not save backup timestamp.');
      }
    });

    // Export password-protected real .docx (ECMA-376 Agile AES-256)
    $('export-docx-btn').addEventListener('click', async () => {
      if (state.authMode !== 'unlocked' || !state.masterPassword || !state.envelope || state.lockPending) return;
      if (!state.vault.items.length) {
        showToast('No saved items to export');
        return;
      }
      if (!window.VisiraDocx || !window.VisiraDocx.createEncryptedDocx) {
        showToast('DOCX encryption module is not available.');
        return;
      }

      const sessionId = state.sessionId;
      const isStillUnlocked = () => (
        state.authMode === 'unlocked' &&
        state.sessionId === sessionId &&
        Boolean(state.masterPassword) &&
        !state.lockPending
      );

      // Step 1: Verify current master password again
      const verified = await promptVerifyCurrentPassword();
      if (!verified || !isStillUnlocked()) return;

      // Step 2: Set separate 8+ character password for the .docx file
      const docxPassword = await promptDocxPassword();
      if (!docxPassword || !isStillUnlocked()) return;

      // Step 3: Build real .docx & encrypt with ECMA-376 Agile AES-256 (never fall back to unencrypted)
      const btn = $('export-docx-btn');
      const labelEl = btn.querySelector('span:not(.icon-inline)');
      const prevLabel = labelEl ? labelEl.textContent : btn.textContent;
      btn.disabled = true;
      if (labelEl) {
        labelEl.textContent = 'Encrypting .docx...';
      } else {
        btn.textContent = 'Encrypting .docx...';
      }

      try {
        const snapshotItems = JSON.parse(JSON.stringify(state.vault.items));
        const encryptedBytes = await window.VisiraDocx.createEncryptedDocx(
          snapshotItems,
          CATEGORY_LABELS,
          CATEGORY_FIELDS,
          APP_VERSION,
          docxPassword
        );
        // Never download if vault locked or session changed during encryption
        if (!isStillUnlocked()) return;
        if (!encryptedBytes || !window.VisiraDocx.isEncrypted(encryptedBytes)) {
          throw new Error('Encrypted output verification failed.');
        }

        const stamp = VaultStorage.getLocalTimestamp();
        VaultStorage.downloadBytes(
          encryptedBytes,
          `vaultnest-export-${stamp}.docx`,
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
        );
        showToast('Encrypted Word (.docx) downloaded');
      } catch (err) {
        if (isStillUnlocked()) {
          showToast('Could not encrypt Word file. Nothing was downloaded.');
        }
      } finally {
        btn.disabled = false;
        if (labelEl) {
          labelEl.textContent = prevLabel;
        } else {
          btn.textContent = prevLabel;
        }
      }
    });

    // Privacy blur toggle (optional masked screen on app switch)
    const privacyBlurBtn = $('privacy-blur-btn');
    if (privacyBlurBtn) {
      privacyBlurBtn.addEventListener('click', async () => {
        const prev = state.privacyBlur;
        state.privacyBlur = !prev;
        syncPrivacyBlurUI();
        try {
          await saveMetaState();
          showToast(state.privacyBlur ? 'Privacy blur enabled' : 'Privacy blur off');
        } catch (err) {
          state.privacyBlur = prev;
          syncPrivacyBlurUI();
          showToast('Could not save privacy setting.');
        }
      });
    }

    // Direct local .vault file link (Chrome/Edge desktop File System Access API)
    const linkFileBtn = $('link-file-btn');
    if (linkFileBtn) {
      linkFileBtn.addEventListener('click', async () => {
        try {
          const handle = await VaultStorage.pickAndLinkVaultFile();
          const granted = await VaultStorage.ensureLinkedWritePermission(handle);
          if (!granted) {
            showToast('Write permission was denied.');
            return;
          }
          state.linkedFileHandle = handle;
          syncLinkedFileUI();
          if (state.envelope) {
            const res = await VaultStorage.writeEnvelopeToHandle(handle, state.envelope);
            if (!res.ok) {
              showToast('File linked, but initial write failed.');
              return;
            }
          }
          showToast(`Linked to ${handle.name}`);
        } catch (err) {
          if (err && err.name === 'AbortError') return;
          showToast(err?.message || 'Could not link file.');
        }
      });
    }

    const unlinkFileBtn = $('unlink-file-btn');
    if (unlinkFileBtn) {
      unlinkFileBtn.addEventListener('click', async () => {
        try {
          await VaultStorage.clearFileHandle();
          state.linkedFileHandle = null;
          syncLinkedFileUI();
          showToast('Local file unlinked');
        } catch (err) {
          showToast('Could not unlink file.');
        }
      });
    }

    // Auto-lock in-app picker
    $('autolock-row-btn').addEventListener('click', openAutoLockModal);
    $('autolock-backdrop').addEventListener('click', closeAutoLockModal);
    $('autolock-cancel-btn').addEventListener('click', closeAutoLockModal);
    document.querySelectorAll('#autolock-options .option-item').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const nextVal = btn.dataset.val;
        const prevSetting = state.autoLockSetting;
        state.autoLockSetting = nextVal;
        syncAutoLockUI();
        closeAutoLockModal();
        try {
          await saveMetaState();
          resetAutoLockTimer();
          showToast(nextVal === 'exit' ? 'Locks automatically on exit' : `Auto-lock: ${AUTO_LOCK_LABELS[nextVal]}`);
        } catch (err) {
          state.autoLockSetting = prevSetting;
          syncAutoLockUI();
          showToast('Could not save auto-lock setting.');
        }
      });
    });

    // Compact row toggle for Change Master Password form
    const toggleChangePwBtn = $('toggle-change-pw-btn');
    const changePwForm = $('change-pw-form');
    if (toggleChangePwBtn && changePwForm) {
      toggleChangePwBtn.addEventListener('click', () => {
        const willOpen = changePwForm.classList.contains('hidden');
        changePwForm.classList.toggle('hidden', !willOpen);
        toggleChangePwBtn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
        if (willOpen) {
          setTimeout(() => $('current-master-pw').focus(), 40);
        } else {
          resetPasswordInput($('current-master-pw'), $('current-pw-toggle'));
          resetPasswordInput($('new-master-pw'), $('new-pw-toggle'));
          resetPasswordInput($('new-master-pw-confirm'), $('confirm-new-pw-toggle'));
          const errEl = $('change-pw-error');
          if (errEl) {
            errEl.textContent = '';
            errEl.classList.add('hidden');
          }
        }
      });
    }

    // Change Master Password toggles
    $('current-pw-toggle').addEventListener('click', () => {
      togglePasswordField($('current-master-pw'), $('current-pw-toggle'));
    });
    $('new-pw-toggle').addEventListener('click', () => {
      togglePasswordField($('new-master-pw'), $('new-pw-toggle'));
    });
    $('confirm-new-pw-toggle').addEventListener('click', () => {
      togglePasswordField($('new-master-pw-confirm'), $('confirm-new-pw-toggle'));
    });

    // Change master password (verify current password first, require 8+ chars, guard session & races)
    $('change-pw-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      if (state.authMode !== 'unlocked' || !state.masterPassword || !state.envelope) return;
      if (state.isChangingPassword) return;

      const currentPw = $('current-master-pw').value;
      const npw = $('new-master-pw').value;
      const cpw = $('new-master-pw-confirm').value;
      const errEl = $('change-pw-error');
      const saveBtn = $('save-master-pw-btn');

      const showErr = (msg) => {
        errEl.textContent = msg;
        errEl.classList.remove('hidden');
      };

      errEl.textContent = '';
      errEl.classList.add('hidden');

      if (!currentPw) {
        showErr('Enter your current master password.');
        return;
      }
      if (npw.length < MIN_NEW_PASSWORD_LENGTH) {
        showErr(`New master password must be at least ${MIN_NEW_PASSWORD_LENGTH} characters.`);
        return;
      }
      if (npw !== cpw) {
        showErr('New passwords do not match.');
        return;
      }

      const sessionId = state.sessionId;
      const oldPassword = state.masterPassword;
      const oldEnvelope = state.envelope;
      const isSameSession = () => (
        state.authMode === 'unlocked' &&
        state.sessionId === sessionId &&
        Boolean(state.masterPassword)
      );

      state.isChangingPassword = true;
      clearTimeout(state.autoLockTimer);
      saveBtn.disabled = true;
      const prevLabel = saveBtn.textContent;
      saveBtn.textContent = 'Updating...';

      try {
        await runWrite(async () => {
          // 1. Cryptographically verify current password against stored encrypted envelope
          if (currentPw !== oldPassword) {
            throw new Error('WRONG_PASSWORD');
          }
          await VaultCrypto.decryptVault(oldEnvelope, currentPw);
          if (!isSameSession()) return;

          // 2. Encrypt with new password into a local variable (do not touch state yet)
          const newEnvelope = await VaultCrypto.encryptVault(state.vault, npw);
          if (!isSameSession()) return;

          // 3. Persist new envelope to IndexedDB (+ linked file if configured)
          await VaultStorage.saveEnvelope(newEnvelope);
          if (!isSameSession()) return;

          if (state.linkedFileHandle) {
            const writeRes = await VaultStorage.writeEnvelopeToHandle(state.linkedFileHandle, newEnvelope);
            if (!writeRes.ok && !state.lockPending) {
              showToast('Password updated, but linked file could not be updated.');
            }
          }

          // 4. Only now commit new password & envelope in memory
          state.masterPassword = npw;
          state.envelope = newEnvelope;
          await saveMetaState();
          if (!isSameSession()) return;

          if (!state.lockPending) {
            updateStats();
            resetPasswordInput($('current-master-pw'), $('current-pw-toggle'));
            resetPasswordInput($('new-master-pw'), $('new-pw-toggle'));
            resetPasswordInput($('new-master-pw-confirm'), $('confirm-new-pw-toggle'));
            if (changePwForm) changePwForm.classList.add('hidden');
            if (toggleChangePwBtn) toggleChangePwBtn.setAttribute('aria-expanded', 'false');
            showToast('Master password updated');
          }
        });
      } catch (err) {
        // Keep oldPassword and oldEnvelope intact ONLY if this exact session is still active
        const msg = err && err.message === 'WRONG_PASSWORD'
          ? 'Incorrect current master password.'
          : 'Could not update master password. Your old password is unchanged.';
        if (isSameSession()) {
          state.masterPassword = oldPassword;
          state.envelope = oldEnvelope;
          if (!state.lockPending) {
            showErr(msg);
          } else {
            showToast(msg);
          }
        }
      } finally {
        state.isChangingPassword = false;
        saveBtn.disabled = false;
        saveBtn.textContent = prevLabel;
        if (state.authMode === 'unlocked' && state.sessionId === sessionId && !state.lockPending) {
          scheduleAutoLockForRemaining();
        }
      }
    });

    // Erase local vault
    $('reset-vault-btn').addEventListener('click', async () => {
      const ok = await showConfirm({
        title: 'Erase Local Vault?',
        message: 'This permanently deletes the encrypted vault on this device. Make sure you exported a backup first.',
        confirmText: 'Erase',
        cancelText: 'Keep'
      });
      if (!ok) return;
      try {
        await VaultStorage.clearVault();
        state.envelope = null;
        state.migrationVault = null;
        finalizeLock('Local vault erased');
      } catch (err) {
        showToast('Could not erase local vault. Please try again.');
      }
    });
  }

  document.addEventListener('DOMContentLoaded', init);
})();

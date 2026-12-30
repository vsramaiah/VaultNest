/* VaultNest Storage Module — IndexedDB encrypted envelope + .vault file Export/Import */
(function (global) {
  'use strict';

  const DB_NAME = 'vaultnest_db';
  const DB_VERSION = 1;
  const STORE_NAME = 'vault_store';
  const VAULT_KEY = 'primary_vault';
  const META_KEY = 'vault_meta';
  const FILE_HANDLE_KEY = 'linked_file_handle';

  function openDB() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = (event) => {
        const db = event.target.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error('Could not open IndexedDB.'));
    });
  }

  async function idbGet(key) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(key);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
      tx.oncomplete = () => db.close();
      tx.onerror = () => db.close();
      tx.onabort = () => db.close();
    });
  }

  async function idbSet(key, value) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const req = tx.objectStore(STORE_NAME).put(value, key);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
      tx.oncomplete = () => db.close();
      tx.onerror = () => db.close();
      tx.onabort = () => db.close();
    });
  }

  async function idbDelete(key) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const req = tx.objectStore(STORE_NAME).delete(key);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
      tx.oncomplete = () => db.close();
      tx.onerror = () => db.close();
      tx.onabort = () => db.close();
    });
  }

  function getLocalTimestamp() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return (
      d.getFullYear() +
      pad(d.getMonth() + 1) +
      pad(d.getDate()) +
      'T' +
      pad(d.getHours()) +
      pad(d.getMinutes()) +
      pad(d.getSeconds())
    );
  }

  function downloadEnvelopeFile(envelope) {
    const json = JSON.stringify(envelope, null, 2);
    const blob = new Blob([json], { type: 'application/octet-stream' });
    const url = URL.createObjectURL(blob);
    const stamp = getLocalTimestamp();
    const a = document.createElement('a');
    a.href = url;
    a.download = `vaultnest-backup-${stamp}.vault`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function readEnvelopeFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result));
          if (!parsed || !parsed.salt || !parsed.iv || !parsed.ciphertext) {
            reject(new Error('Selected file is not a valid VaultNest .vault backup.'));
            return;
          }
          resolve(parsed);
        } catch (err) {
          reject(new Error('Could not parse backup file.'));
        }
      };
      reader.onerror = () => reject(new Error('Failed to read file.'));
      reader.readAsText(file);
    });
  }

  function downloadBytes(bytes, filename, mimeType) {
    const blob = new Blob([bytes], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function supportsFileSystemAccess() {
    return typeof global.showSaveFilePicker === 'function';
  }

  async function pickAndLinkVaultFile() {
    if (!supportsFileSystemAccess()) {
      throw new Error('Direct file linking requires Chrome or Edge on desktop.');
    }
    const handle = await global.showSaveFilePicker({
      suggestedName: 'vaultnest.vault',
      types: [{
        description: 'VaultNest Encrypted Backup',
        accept: { 'application/json': ['.vault'] }
      }]
    });
    await idbSet(FILE_HANDLE_KEY, handle);
    return handle;
  }

  async function writeEnvelopeToHandle(handle, envelope) {
    if (!handle || typeof handle.createWritable !== 'function') return { ok: false, reason: 'missing' };
    try {
      if (typeof handle.queryPermission === 'function') {
        const perm = await handle.queryPermission({ mode: 'readwrite' });
        if (perm !== 'granted') return { ok: false, reason: 'permission' };
      }
      const writable = await handle.createWritable();
      await writable.write(JSON.stringify(envelope, null, 2));
      await writable.close();
      return { ok: true };
    } catch (err) {
      return { ok: false, reason: 'error', error: err };
    }
  }

  async function ensureLinkedWritePermission(handle) {
    if (!handle) return false;
    if (typeof handle.queryPermission === 'function') {
      const current = await handle.queryPermission({ mode: 'readwrite' });
      if (current === 'granted') return true;
    }
    if (typeof handle.requestPermission === 'function') {
      const next = await handle.requestPermission({ mode: 'readwrite' });
      return next === 'granted';
    }
    return false;
  }

  global.VaultStorage = {
    loadEnvelope: () => idbGet(VAULT_KEY),
    saveEnvelope: (envelope) => idbSet(VAULT_KEY, envelope),
    clearVault: () => idbDelete(VAULT_KEY),
    loadMeta: () => idbGet(META_KEY),
    saveMeta: (meta) => idbSet(META_KEY, meta),
    loadFileHandle: () => idbGet(FILE_HANDLE_KEY),
    clearFileHandle: () => idbDelete(FILE_HANDLE_KEY),
    supportsFileSystemAccess,
    pickAndLinkVaultFile,
    writeEnvelopeToHandle,
    ensureLinkedWritePermission,
    getLocalTimestamp,
    downloadBytes,
    downloadEnvelopeFile,
    readEnvelopeFile
  };
})(window);

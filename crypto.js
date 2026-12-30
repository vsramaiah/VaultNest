/* VaultNest Crypto Module — Web Crypto API (PBKDF2-SHA256 + AES-256-GCM) */
(function (global) {
  'use strict';

  const VAULT_VERSION = 1;
  const PBKDF2_ITERATIONS = 600000;
  const LEGACY_PBKDF2_ITERATIONS = 310000;
  const SALT_BYTES = 16;
  const IV_BYTES = 12;

  const encoder = new TextEncoder();
  const decoder = new TextDecoder();

  function bytesToBase64(bytes) {
    let binary = '';
    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  }

  function base64ToBytes(b64) {
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }

  async function deriveKey(password, saltBytes, iterations) {
    const keyMaterial = await crypto.subtle.importKey(
      'raw',
      encoder.encode(password),
      { name: 'PBKDF2' },
      false,
      ['deriveKey']
    );

    return crypto.subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt: saltBytes,
        iterations: iterations || PBKDF2_ITERATIONS,
        hash: 'SHA-256'
      },
      keyMaterial,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt']
    );
  }

  async function encryptVault(dataObject, password) {
    const salt = crypto.getRandomValues(new Uint8Array(SALT_BYTES));
    const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES));
    const key = await deriveKey(password, salt, PBKDF2_ITERATIONS);
    const plaintext = encoder.encode(JSON.stringify(dataObject));

    const ciphertextBuf = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      key,
      plaintext
    );

    return {
      app: 'VaultNest',
      version: VAULT_VERSION,
      kdf: 'PBKDF2-SHA256',
      iterations: PBKDF2_ITERATIONS,
      salt: bytesToBase64(salt),
      iv: bytesToBase64(iv),
      ciphertext: bytesToBase64(new Uint8Array(ciphertextBuf)),
      updatedAt: new Date().toISOString()
    };
  }

  async function decryptVault(envelope, password) {
    if (!envelope || !envelope.salt || !envelope.iv || !envelope.ciphertext) {
      throw new Error('Invalid vault file format.');
    }

    const salt = base64ToBytes(envelope.salt);
    const iv = base64ToBytes(envelope.iv);
    const ciphertext = base64ToBytes(envelope.ciphertext);
    const parsedIterations = Number(envelope.iterations);
    const iterations = (Number.isFinite(parsedIterations) && parsedIterations > 0)
      ? parsedIterations
      : LEGACY_PBKDF2_ITERATIONS;
    const key = await deriveKey(password, salt, iterations);

    const plaintextBuf = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv },
      key,
      ciphertext
    );

    return JSON.parse(decoder.decode(plaintextBuf));
  }

  function generatePassword(length = 16) {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*_-+=?';
    const len = chars.length;
    const limit = Math.floor(0x100000000 / len) * len;
    const buf = new Uint32Array(1);
    let out = '';
    while (out.length < length) {
      crypto.getRandomValues(buf);
      if (buf[0] < limit) {
        out += chars[buf[0] % len];
      }
    }
    return out;
  }

  global.VaultCrypto = {
    VAULT_VERSION,
    PBKDF2_ITERATIONS,
    encryptVault,
    decryptVault,
    generatePassword
  };
})(window);

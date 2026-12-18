
/**
 * ============================================================
 * CYBERSHIELD — SECURITY ENGINE
 * ============================================================
 * File: assets/js/03-security.js
 * Architecture: IIFE | ES2022 | Web Crypto API
 *
 * SECURITY MODULES:
 * 01. HTTPS enforcement
 * 02. Secure context verification
 * 03. AES-256-GCM encryption
 * 04. PBKDF2-SHA256 key derivation
 * 05. Random salt and IV generation
 * 06. Data masking
 * 07. Input integrity validation
 * 08. Anti-tampering checks
 * 09. Secure DOM utilities
 * 10. Security event monitoring
 *
 * NOTE:
 * Client-side JavaScript is not a replacement for
 * server-side security controls or HTTP security headers.
 * ============================================================
 */

"use strict";

(() => {

  /* ==========================================================
     01. CONFIGURATION
  ========================================================== */

  const CONFIG = Object.freeze({
    version: "1.0.0",

    crypto: Object.freeze({
      algorithm: "AES-GCM",
      keyLength: 256,
      hash: "SHA-256",
      iterations: 310000,
      saltLength: 16,
      ivLength: 12,
      tagLength: 128
    }),

    limits: Object.freeze({
      maxInputLength: 10000,
      minPasswordLength: 12
    }),

    localHosts: Object.freeze([
      "localhost",
      "127.0.0.1",
      "::1"
    ])
  });

  /* ==========================================================
     02. PRIVATE STATE
  ========================================================== */

  const state = {
    initialized: false,
    secure: false,
    events: 0
  };

  const encoder = new TextEncoder();
  const decoder = new TextDecoder("utf-8", {
    fatal: true
  });

  /* ==========================================================
     03. ENVIRONMENT SECURITY
  ========================================================== */

  function isLocalEnvironment() {
    return CONFIG.localHosts.includes(
      location.hostname
    );
  }

  function isSecureContext() {
    return (
      globalThis.isSecureContext === true &&
      Boolean(
        globalThis.crypto &&
        globalThis.crypto.subtle
      )
    );
  }

  function enforceHTTPS() {
    if (
      location.protocol === "http:" &&
      !isLocalEnvironment()
    ) {
      const secureURL = new URL(location.href);

      secureURL.protocol = "https:";

      location.replace(secureURL.href);

      return false;
    }

    return true;
  }

  function verifyEnvironment() {
    if (!enforceHTTPS()) {
      state.secure = false;
      return false;
    }

    if (!isSecureContext()) {
      state.secure = false;

      console.error(
        "[CyberShield Security] Web Crypto requires a secure context."
      );

      return false;
    }

    state.secure = true;

    return true;
  }

  /* ==========================================================
     04. INPUT VALIDATION
  ========================================================== */

  function validateText(value) {
    if (typeof value !== "string") {
      throw new TypeError(
        "El contenido debe ser una cadena de texto."
      );
    }

    if (
      value.length >
      CONFIG.limits.maxInputLength
    ) {
      throw new RangeError(
        "El contenido supera el límite permitido."
      );
    }

    return value.normalize("NFC");
  }

  function validatePassword(password) {
    if (
      typeof password !== "string" ||
      password.length <
      CONFIG.limits.minPasswordLength
    ) {
      throw new Error(
        "La contraseña debe tener al menos 12 caracteres."
      );
    }

    return password;
  }

  /* ==========================================================
     05. RANDOM CRYPTOGRAPHIC DATA
  ========================================================== */

  function randomBytes(length) {
    if (!verifyEnvironment()) {
      throw new Error(
        "Contexto criptográfico no seguro."
      );
    }

    return crypto.getRandomValues(
      new Uint8Array(length)
    );
  }

  /* ==========================================================
     06. BASE64 UTILITIES
  ========================================================== */

  function encodeBase64(bytes) {
    let binary = "";

    const chunkSize = 0x8000;

    for (
      let offset = 0;
      offset < bytes.length;
      offset += chunkSize
    ) {
      const chunk = bytes.subarray(
        offset,
        Math.min(
          offset + chunkSize,
          bytes.length
        )
      );

      binary += String.fromCharCode(...chunk);
    }

    return btoa(binary);
  }

  function decodeBase64(value) {
    if (
      typeof value !== "string" ||
      !/^[A-Za-z0-9+/]*={0,2}$/.test(value) ||
      value.length % 4 !== 0
    ) {
      throw new Error("Base64 inválido.");
    }

    const binary = atob(value);

    return Uint8Array.from(
      binary,
      char => char.charCodeAt(0)
    );
  }

  /* ==========================================================
     07. PBKDF2 KEY DERIVATION
  ========================================================== */

  async function deriveKey(password, salt, usages) {
    if (!verifyEnvironment()) {
      throw new Error(
        "Web Crypto no está disponible."
      );
    }

    validatePassword(password);

    const keyMaterial = await crypto.subtle.importKey(
      "raw",
      encoder.encode(password),
      {
        name: "PBKDF2"
      },
      false,
      ["deriveKey"]
    );

    return crypto.subtle.deriveKey(
      {
        name: "PBKDF2",
        salt,
        iterations: CONFIG.crypto.iterations,
        hash: CONFIG.crypto.hash
      },

      keyMaterial,

      {
        name: CONFIG.crypto.algorithm,
        length: CONFIG.crypto.keyLength
      },

      false,

      usages
    );
  }

  /* ==========================================================
     08. AES-256-GCM ENCRYPTION
  ========================================================== */

  async function encryptData(plainText, password) {
    if (!verifyEnvironment()) {
      throw new Error(
        "Se requiere HTTPS para cifrar datos."
      );
    }

    const text = validateText(plainText);

    const salt = randomBytes(
      CONFIG.crypto.saltLength
    );

    const iv = randomBytes(
      CONFIG.crypto.ivLength
    );

    const key = await deriveKey(
      password,
      salt,
      ["encrypt"]
    );

    const encrypted = await crypto.subtle.encrypt(
      {
        name: CONFIG.crypto.algorithm,
        iv,
        tagLength: CONFIG.crypto.tagLength
      },

      key,

      encoder.encode(text)
    );

    return Object.freeze({
      version: 1,
      algorithm: "AES-256-GCM",
      kdf: "PBKDF2-SHA256",
      iterations: CONFIG.crypto.iterations,
      salt: encodeBase64(salt),
      iv: encodeBase64(iv),
      ciphertext: encodeBase64(
        new Uint8Array(encrypted)
      )
    });
  }

  /* ==========================================================
     09. AES-256-GCM DECRYPTION
  ========================================================== */

  async function decryptData(payload, password) {
    if (!verifyEnvironment()) {
      throw new Error(
        "Se requiere HTTPS para descifrar datos."
      );
    }

    if (
      typeof payload === "string"
    ) {
      payload = JSON.parse(payload);
    }

    if (
      !payload ||
      payload.version !== 1 ||
      payload.algorithm !== "AES-256-GCM" ||
      payload.kdf !== "PBKDF2-SHA256" ||
      payload.iterations !== CONFIG.crypto.iterations
    ) {
      throw new Error(
        "Formato criptográfico no reconocido."
      );
    }

    const salt = decodeBase64(payload.salt);
    const iv = decodeBase64(payload.iv);
    const ciphertext = decodeBase64(
      payload.ciphertext
    );

    if (
      salt.length !== CONFIG.crypto.saltLength ||
      iv.length !== CONFIG.crypto.ivLength ||
      ciphertext.length < 16
    ) {
      throw new Error(
        "Los parámetros del cifrado son inválidos."
      );
    }

    const key = await deriveKey(
      password,
      salt,
      ["decrypt"]
    );

    try {
      const decrypted = await crypto.subtle.decrypt(
        {
          name: CONFIG.crypto.algorithm,
          iv,
          tagLength: CONFIG.crypto.tagLength
        },

        key,

        ciphertext
      );

      return decoder.decode(decrypted);

    } catch {
      throw new Error(
        "No se pudo descifrar: contraseña incorrecta o datos alterados."
      );
    }
  }

  /* ==========================================================
     10. DATA MASKING
  ========================================================== */

  function maskEmail(email) {
    const value = String(email || "").trim();
    const position = value.lastIndexOf("@");

    if (
      position <= 0 ||
      position === value.length - 1
    ) {
      return "••••••";
    }

    const user = value.substring(0, position);
    const domain = value.substring(position + 1);

    return (
      user.substring(0, 2) +
      "••••@" +
      domain
    );
  }

  function maskName(name) {
    return String(name || "")
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .map(word => {
        return word.charAt(0) + "•••";
      })
      .join(" ");
  }

  function maskPhone(phone) {
    const digits = String(phone || "")
      .replace(/\D/g, "");

    if (digits.length < 4) {
      return "••••";
    }

    return (
      "••••••" +
      digits.slice(-4)
    );
  }

  function maskCardNumber(number) {
    const digits = String(number || "")
      .replace(/\D/g, "");

    if (digits.length < 4) {
      return "••••";
    }

    return (
      "•••• •••• •••• " +
      digits.slice(-4)
    );
  }

  /* ==========================================================
     11. DATA INTEGRITY
  ========================================================== */

  async function generateSHA256(value) {
    if (!verifyEnvironment()) {
      throw new Error(
        "Web Crypto no está disponible."
      );
    }

    const data = encoder.encode(
      validateText(value)
    );

    const digest = await crypto.subtle.digest(
      "SHA-256",
      data
    );

    return encodeBase64(
      new Uint8Array(digest)
    );
  }

  async function verifySHA256(value, expectedHash) {
    const actualHash = await generateSHA256(value);

    const actualBytes = encoder.encode(actualHash);
    const expectedBytes = encoder.encode(expectedHash);

    if (actualBytes.length !== expectedBytes.length) {
      return false;
    }

    let difference = 0;

    for (
      let index = 0;
      index < actualBytes.length;
      index++
    ) {
      difference |=
        actualBytes[index] ^ expectedBytes[index];
    }

    return difference === 0;
  }

  /* ==========================================================
     12. SAFE DOM OUTPUT
  ========================================================== */

  function safeText(element, value) {
    if (!(element instanceof Element)) {
      throw new TypeError(
        "Se requiere un elemento DOM válido."
      );
    }

    element.textContent = String(value ?? "");
  }

  /* ==========================================================
     13. SECURITY EVENT AUDIT
  ========================================================== */

  function audit(eventName, metadata = {}) {
    const allowedEvents = [
      "SECURITY_INITIALIZED",
      "HTTPS_VERIFIED",
      "CRYPTO_OPERATION",
      "DATA_MASKED",
      "INTEGRITY_CHECK"
    ];

    if (!allowedEvents.includes(eventName)) {
      return false;
    }

    state.events++;

    // No registrar contraseñas, correos ni datos personales.
    console.info(
      "[CyberShield Audit]",
      Object.freeze({
        event: eventName,
        timestamp: new Date().toISOString(),
        sequence: state.events,
        metadata
      })
    );

    return true;
  }

  /* ==========================================================
     14. PUBLIC SECURITY API
  ========================================================== */

  const Security = Object.freeze({

    version: CONFIG.version,

    isSecureContext,

    verifyEnvironment,

    encryptData,

    decryptData,

    maskEmail,

    maskName,

    maskPhone,

    maskCardNumber,

    generateSHA256,

    verifySHA256,

    safeText,

    audit

  });

  Object.defineProperty(
    window,
    "CyberShieldSecurity",
    {
      value: Security,
      writable: false,
      configurable: false,
      enumerable: false
    }
  );

  /* ==========================================================
     15. INITIALIZATION
  ========================================================== */

  function initialize() {
    if (state.initialized) return;

    if (!verifyEnvironment()) return;

    state.initialized = true;

    audit("SECURITY_INITIALIZED", {
      version: CONFIG.version,
      protocol: location.protocol,
      crypto: "Web Crypto API",
      encryption: "AES-256-GCM"
    });

    audit("HTTPS_VERIFIED");
  }

  if (document.readyState === "loading") {
    document.addEventListener(
      "DOMContentLoaded",
      initialize,
      { once: true }
    );
  } else {
    initialize();
  }

})();


/**
 * ============================================================
 * CYBERSHIELD PORTFOLIO — CONTACT ENGINE
 * ============================================================
 * File: assets/js/02-contact.js
 * Architecture: Modular IIFE | ES2022 | Fetch API
 *
 * Security:
 * - HTTPS enforcement
 * - Strict client-side validation
 * - Input normalization
 * - Honeypot anti-spam
 * - Submission cooldown
 * - Request timeout
 * - Duplicate submission protection
 * - Safe DOM status rendering
 * - Formspree HTTPS integration
 *
 * IMPORTANT:
 * Server-side validation, CAPTCHA and rate limiting
 * must also be configured at the form provider.
 * ============================================================
 */

"use strict";

(() => {
  /* ==========================================================
     01. CONFIGURATION
  ========================================================== */

  const CONFIG = Object.freeze({
    endpoint: "https://formspree.io/f/xandooww",

    timeout: 20000,
    cooldown: 15000,

    limits: Object.freeze({
      nameMin: 2,
      nameMax: 80,
      emailMax: 254,
      subjectMin: 3,
      subjectMax: 120,
      messageMin: 10,
      messageMax: 3000
    }),

    selectors: Object.freeze({
      form: "#contact-form",
      name: "#name",
      email: "#email",
      subject: "#subject",
      message: "#message",
      company: "#company",
      status: "#form-status",
      submit: '[type="submit"]',
      honeypot: '[name="_gotcha"]',
      counter: "#word-counter"
    })
  });

  /* ==========================================================
     02. PRIVATE STATE
  ========================================================== */

  const state = {
    initialized: false,
    submitting: false,
    lastSubmission: 0,
    controller: null
  };

  /* ==========================================================
     03. DOM UTILITIES
  ========================================================== */

  const $ = (selector, root = document) =>
    root.querySelector(selector);

  const normalize = value =>
    String(value ?? "")
      .normalize("NFC")
      .replace(/\r\n?/g, "\n")
      .trim();

  function getFields(form) {
    return {
      name: $(CONFIG.selectors.name, form),
      email: $(CONFIG.selectors.email, form),
      subject: $(CONFIG.selectors.subject, form),
      message: $(CONFIG.selectors.message, form),
      company: $(CONFIG.selectors.company, form)
    };
  }

  function setStatus(form, message, type = "info") {
    const element = $(CONFIG.selectors.status, form);

    if (!element) return;

    element.textContent = message;
    element.dataset.type = type;
    element.setAttribute(
      "role",
      type === "error" ? "alert" : "status"
    );
    element.setAttribute("aria-live", "polite");
  }

  function setLoading(form, loading) {
    const button = $(CONFIG.selectors.submit, form);

    if (!button) return;

    button.disabled = loading;
    button.setAttribute("aria-busy", String(loading));
  }

  /* ==========================================================
     04. SECURITY CONTEXT
  ========================================================== */

  function isSecureConnection() {
    const localHosts = [
      "localhost",
      "127.0.0.1",
      "::1"
    ];

    return (
      location.protocol === "https:" ||
      (
        location.protocol === "http:" &&
        localHosts.includes(location.hostname)
      )
    );
  }

  function enforceHTTPS() {
    if (
      location.protocol === "http:" &&
      ![
        "localhost",
        "127.0.0.1",
        "::1"
      ].includes(location.hostname)
    ) {
      const secureURL = new URL(location.href);

      secureURL.protocol = "https:";

      location.replace(secureURL.href);

      return false;
    }

    return true;
  }

  /* ==========================================================
     05. INPUT NORMALIZATION
  ========================================================== */

  function sanitizeText(value) {
    return normalize(value)
      .replace(/\u0000/g, "")
      .replace(/[\u0001-\u0008\u000B\u000C\u000E-\u001F]/g, "");
  }

  function normalizeEmail(value) {
    return normalize(value).toLowerCase();
  }

  /* ==========================================================
     06. VALIDATION ENGINE
  ========================================================== */

  const validators = {

    name(value) {
      const text = sanitizeText(value);

      if (text.length < CONFIG.limits.nameMin) {
        return "El nombre debe tener al menos 2 caracteres.";
      }

      if (text.length > CONFIG.limits.nameMax) {
        return "El nombre supera el límite de 80 caracteres.";
      }

      if (!/^[\p{L}\p{M}\s.'’-]+$/u.test(text)) {
        return "El nombre contiene caracteres no permitidos.";
      }

      return null;
    },

    email(value) {
      const email = normalizeEmail(value);

      if (email.length > CONFIG.limits.emailMax) {
        return "El correo supera la longitud permitida.";
      }

      const pattern =
        /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;

      if (!pattern.test(email)) {
        return "Introduce un correo electrónico válido.";
      }

      return null;
    },

    subject(value) {
      const text = sanitizeText(value);

      if (text.length < CONFIG.limits.subjectMin) {
        return "Selecciona o introduce un asunto válido.";
      }

      if (text.length > CONFIG.limits.subjectMax) {
        return "El asunto supera los 120 caracteres.";
      }

      return null;
    },

    message(value) {
      const text = sanitizeText(value);

      if (text.length < CONFIG.limits.messageMin) {
        return "El mensaje debe tener al menos 10 caracteres.";
      }

      if (text.length > CONFIG.limits.messageMax) {
        return "El mensaje supera los 3000 caracteres.";
      }

      return null;
    }

  };

  function clearError(field) {
    if (!field) return;

    field.setCustomValidity("");
    field.removeAttribute("aria-invalid");

    const errorElement = document.getElementById(
      `${field.id}-error`
    );

    if (errorElement) {
      errorElement.textContent = "";
    }
  }

  function displayError(field, message) {
    if (!field) return;

    field.setCustomValidity(message);
    field.setAttribute("aria-invalid", "true");

    const errorElement = document.getElementById(
      `${field.id}-error`
    );

    if (errorElement) {
      errorElement.textContent = message;
    }
  }

  function validateForm(form) {
    const fields = getFields(form);

    const checks = [
      ["name", fields.name],
      ["email", fields.email],
      ["subject", fields.subject],
      ["message", fields.message]
    ];

    let valid = true;
    let firstInvalid = null;

    for (const [key, field] of checks) {
      if (!field) {
        valid = false;
        continue;
      }

      clearError(field);

      const error = validators[key](field.value);

      if (error) {
        displayError(field, error);
        valid = false;

        if (!firstInvalid) {
          firstInvalid = field;
        }
      }
    }

    if (firstInvalid) {
      firstInvalid.focus();
    }

    return valid;
  }

  /* ==========================================================
     07. ANTI-SPAM PROTECTION
  ========================================================== */

  function checkHoneypot(form) {
    const field = $(CONFIG.selectors.honeypot, form);

    return !field || field.value.trim() === "";
  }

  function checkCooldown() {
    return (
      Date.now() - state.lastSubmission >= CONFIG.cooldown
    );
  }

  /* ==========================================================
     08. FORM DATA BUILDER
  ========================================================== */

  function buildPayload(form) {
    const fields = getFields(form);

    const payload = new FormData(form);

    payload.set(
      "name",
      sanitizeText(fields.name.value)
    );

    payload.set(
      "email",
      normalizeEmail(fields.email.value)
    );

    payload.set(
      "subject",
      sanitizeText(fields.subject.value)
    );

    payload.set(
      "message",
      sanitizeText(fields.message.value)
    );

    // Reply-To para facilitar la respuesta desde el email.
    payload.set(
      "_replyto",
      normalizeEmail(fields.email.value)
    );

    return payload;
  }

  /* ==========================================================
     09. NETWORK REQUEST ENGINE
  ========================================================== */

  async function sendRequest(payload) {
    state.controller = new AbortController();

    const timeout = setTimeout(() => {
      state.controller?.abort();
    }, CONFIG.timeout);

    try {
      const response = await fetch(CONFIG.endpoint, {
        method: "POST",
        body: payload,

        headers: {
          Accept: "application/json"
        },

        mode: "cors",
        credentials: "omit",
        cache: "no-store",
        redirect: "error",
        referrerPolicy: "strict-origin-when-cross-origin",

        signal: state.controller.signal
      });

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        const providerErrors = Array.isArray(result.errors)
          ? result.errors
              .map(error => error.message)
              .filter(Boolean)
              .join(" ")
          : "";

        throw new Error(
          providerErrors ||
          `El servicio de correo respondió con HTTP ${response.status}.`
        );
      }

      return result;

    } finally {
      clearTimeout(timeout);
      state.controller = null;
    }
  }

  /* ==========================================================
     10. CHARACTER COUNTER
  ========================================================== */

  function updateCounter(form) {
    const message = $(CONFIG.selectors.message, form);
    const counter = $(CONFIG.selectors.counter, form);

    if (!message || !counter) return;

    const length = message.value.length;

    counter.textContent =
      `${length}/${CONFIG.limits.messageMax} caracteres`;

    counter.classList.toggle(
      "is-limit-reached",
      length >= CONFIG.limits.messageMax
    );
  }

  /* ==========================================================
     11. EVENT HANDLERS
  ========================================================== */

  function bindFieldEvents(form) {
    const fields = getFields(form);

    Object.values(fields).forEach(field => {
      if (!field) return;

      field.addEventListener("input", () => {
        clearError(field);
      });
    });

    fields.message?.addEventListener("input", () => {
      updateCounter(form);
    });
  }

  /* ==========================================================
     12. SUBMISSION CONTROLLER
  ========================================================== */

  async function handleSubmit(event) {
    event.preventDefault();

    const form = event.currentTarget;

    if (state.submitting) return;

    if (!isSecureConnection()) {
      setStatus(
        form,
        "Se requiere una conexión HTTPS para enviar el formulario.",
        "error"
      );

      return;
    }

    if (!checkHoneypot(form)) {
      setStatus(
        form,
        "No se pudo procesar la solicitud.",
        "error"
      );

      return;
    }

    if (!validateForm(form)) {
      setStatus(
        form,
        "Revisa los campos indicados antes de continuar.",
        "error"
      );

      form.reportValidity();

      return;
    }

    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    if (!checkCooldown()) {
      setStatus(
        form,
        "Espera unos segundos antes de volver a enviar.",
        "error"
      );

      return;
    }

    state.submitting = true;
    setLoading(form, true);

    setStatus(
      form,
      "Enviando mensaje de forma segura...",
      "info"
    );

    try {
      const payload = buildPayload(form);

      await sendRequest(payload);

      state.lastSubmission = Date.now();

      form.reset();
      updateCounter(form);

      setStatus(
        form,
        "¡Mensaje enviado correctamente! Gracias por contactarme.",
        "success"
      );

    } catch (error) {
      const message =
        error.name === "AbortError"
          ? "Tiempo de espera agotado. Inténtalo nuevamente."
          : "No se pudo enviar el mensaje. Comprueba tu conexión e inténtalo de nuevo.";

      setStatus(form, message, "error");

      console.error(
        "[CyberShield Contact]",
        error.message
      );

    } finally {
      state.submitting = false;
      setLoading(form, false);
    }
  }

  /* ==========================================================
     13. INITIALIZATION
  ========================================================== */

  function initialize() {
    if (state.initialized) return;

    if (!enforceHTTPS()) return;

    const form = $(CONFIG.selectors.form);

    if (!form) {
      console.warn(
        "[CyberShield Contact] Formulario no encontrado."
      );

      return;
    }

    if (!form.matches("form")) {
      console.error(
        "[CyberShield Contact] El selector no corresponde a un formulario."
      );

      return;
    }

    if (!form.action.startsWith("https://")) {
      console.error(
        "[CyberShield Contact] Endpoint HTTPS obligatorio."
      );

      setStatus(
        form,
        "La configuración del servicio de correo no es segura.",
        "error"
      );

      return;
    }

    bindFieldEvents(form);

    updateCounter(form);

    form.addEventListener("submit", handleSubmit);

    state.initialized = true;

    console.info(
      "[CyberShield Contact] Contact Engine initialized."
    );
  }

  /* ==========================================================
     14. BOOTSTRAP
  ========================================================== */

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

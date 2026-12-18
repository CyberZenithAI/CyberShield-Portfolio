/* Aplicación principal del portafolio. */
(() => {
  'use strict';

  const ready = (callback) => {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', callback, { once: true });
    } else callback();
  };

  ready(() => {
    const menuToggle = document.getElementById('menuToggle');
    const navLinks = document.getElementById('navLinks');

    if (menuToggle && navLinks) {
      menuToggle.addEventListener('click', () => {
        const isOpen = menuToggle.classList.toggle('active');
        navLinks.classList.toggle('active', isOpen);
        menuToggle.setAttribute('aria-expanded', String(isOpen));
        menuToggle.setAttribute('aria-label', isOpen ? 'Cerrar menú' : 'Abrir menú');
      });

      navLinks.querySelectorAll('a').forEach((link) => {
        link.addEventListener('click', () => {
          menuToggle.classList.remove('active');
          navLinks.classList.remove('active');
          menuToggle.setAttribute('aria-expanded', 'false');
          menuToggle.setAttribute('aria-label', 'Abrir menú');
        });
      });
    }

    const backToTop = document.getElementById('backToTop');
    const updateBackToTop = () => {
      if (backToTop) backToTop.classList.toggle('visible', window.scrollY > 420);
    };
    window.addEventListener('scroll', updateBackToTop, { passive: true });
    updateBackToTop();
    backToTop?.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

    const skillBars = document.querySelectorAll('.level-bar[data-level]');
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver((entries, currentObserver) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const bar = entry.target;
          const level = Number(bar.dataset.level);
          if (Number.isFinite(level)) bar.style.width = `${Math.min(100, Math.max(0, level))}%`;
          currentObserver.unobserve(bar);
        });
      }, { threshold: 0.15 });
      skillBars.forEach((bar) => observer.observe(bar));
    } else {
      skillBars.forEach((bar) => {
        const level = Number(bar.dataset.level);
        if (Number.isFinite(level)) bar.style.width = `${Math.min(100, Math.max(0, level))}%`;
      });
    }

    const revealItems = document.querySelectorAll('section, .project-card, .certification-card, .badge-card');
    if ('IntersectionObserver' in window) {
      const revealObserver = new IntersectionObserver((entries, currentObserver) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            currentObserver.unobserve(entry.target);
          }
        });
      }, { threshold: 0.06 });
      revealItems.forEach((item) => {
        item.classList.add('fade-in');
        revealObserver.observe(item);
      });
    }

    const terminal = document.querySelector('.terminal-content');
    if (terminal && !terminal.dataset.initialized) {
      terminal.dataset.initialized = 'true';
      window.setTimeout(() => {
        const command = document.createElement('div');
        const prompt = document.createElement('span');
        prompt.className = 'prompt';
        prompt.textContent = '$ ';
        const text = document.createElement('span');
        text.className = 'command';
        text.textContent = 'profile --status';
        command.append(prompt, text);
        terminal.append(command);

        const response = document.createElement('div');
        response.textContent = '> SENATI 5/6 · Red Hat Academy System Administration I & II';
        terminal.append(response);
      }, 1800);
    }

    document.querySelectorAll('a[target="_blank"]').forEach((link) => {
      link.setAttribute('rel', 'noopener noreferrer');
    });
  });
})();

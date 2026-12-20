// Esperar a que el DOM esté completamente cargado
document.addEventListener('DOMContentLoaded', () => {
    
    // 1. Menú Móvil Toggle (Seguro y accesible)
    const mobileMenuBtn = document.querySelector('.mobile-menu-btn');
    const navLinks = document.querySelector('.nav-links');
    const hamburger = document.querySelector('.hamburger');

    if (mobileMenuBtn && navLinks) {
        mobileMenuBtn.addEventListener('click', () => {
            const isExpanded = mobileMenuBtn.getAttribute('aria-expanded') === 'true';
            mobileMenuBtn.setAttribute('aria-expanded', !isExpanded);
            navLinks.classList.toggle('active');
            
            // Animación simple del hamburger
            if (navLinks.classList.contains('active')) {
                hamburger.style.backgroundColor = 'transparent';
                hamburger.style.transform = 'rotate(45deg)';
                hamburger.style.top = '0';
            } else {
                hamburger.style.backgroundColor = 'var(--text-primary)';
                hamburger.style.transform = 'rotate(0)';
                hamburger.style.top = '0';
            }
        });

        // Cerrar menú al hacer clic en un enlace
        document.querySelectorAll('.nav-links a').forEach(link => {
            link.addEventListener('click', () => {
                navLinks.classList.remove('active');
                mobileMenuBtn.setAttribute('aria-expanded', 'false');
                hamburger.style.backgroundColor = 'var(--text-primary)';
                hamburger.style.transform = 'rotate(0)';
            });
        });
    }

    // 2. Efecto de escritura tipo terminal en el Hero (Opcional, ligero)
    const terminalText = document.querySelector('.terminal-text');
    if (terminalText) {
        const text = terminalText.textContent;
        terminalText.textContent = '';
        let i = 0;
        
        function typeWriter() {
            if (i < text.length) {
                terminalText.textContent += text.charAt(i);
                i++;
                setTimeout(typeWriter, 50); // Velocidad de escritura
            }
        }
        
        // Iniciar efecto después de un breve retraso
        setTimeout(typeWriter, 500);
    }

    // 3. Smooth Scroll para navegadores antiguos que no soporten CSS scroll-behavior
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const targetId = this.getAttribute('href');
            if (targetId === '#') return;
            
            const targetElement = document.querySelector(targetId);
            if (targetElement) {
                targetElement.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });

    // 4. Detección de reducción de movimiento (Accesibilidad)
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (prefersReducedMotion.matches) {
        document.documentElement.style.scrollBehavior = 'auto';
        // Desactivar animaciones si el usuario lo prefiere
        const style = document.createElement('style');
        style.innerHTML = `
            * {
                animation-duration: 0.01ms !important;
                animation-iteration-count: 1 !important;
                transition-duration: 0.01ms !important;
            }
        `;
        document.head.appendChild(style);
    }
});

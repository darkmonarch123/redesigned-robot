/**
 * Prodesign CAD - Main JavaScript
 * Vanilla JS utilities for the application
 */

(function() {
    'use strict';

    const Prodesign = {
        /**
         * Initialize the application
         */
        init() {
            this.setupModalHandlers();
            this.setupFlashMessages();
            this.setupPasswordToggles();
        },

        /**
         * Modal management
         */
        setupModalHandlers() {
            document.addEventListener('click', (e) => {
                const openBtn = e.target.closest('[data-modal-open]');
                if (openBtn) {
                    const modalId = openBtn.dataset.modalOpen;
                    this.openModal(modalId);
                }

                const closeBtn = e.target.closest('.modal-close, [data-modal-close]');
                if (closeBtn) {
                    const modal = closeBtn.closest('.modal-overlay');
                    if (modal) {
                        this.closeModal(modal.id);
                    }
                }

                const overlay = e.target.closest('.modal-overlay');
                if (overlay && e.target === overlay) {
                    this.closeModal(overlay.id);
                }
            });

            document.addEventListener('keydown', (e) => {
                if (e.key === 'Escape') {
                    const modal = document.querySelector('.modal-overlay.visible');
                    if (modal) {
                        this.closeModal(modal.id);
                    }
                }
            });
        },

        openModal(modalId) {
            const modal = document.getElementById(modalId);
            if (modal) {
                modal.hidden = false;
                modal.classList.add('visible');
                document.body.style.overflow = 'hidden';

                const firstInput = modal.querySelector('input, textarea, select');
                if (firstInput) {
                    setTimeout(() => firstInput.focus(), 100);
                }
            }
        },

        closeModal(modalId) {
            const modal = document.getElementById(modalId);
            if (modal) {
                modal.classList.remove('visible');
                document.body.style.overflow = '';
                setTimeout(() => {
                    modal.hidden = true;
                }, 240);
            }
        },

        /**
         * Flash message auto-dismiss
         */
        setupFlashMessages() {
            const flashes = document.querySelectorAll('.flash');
            flashes.forEach(flash => {
                setTimeout(() => {
                    flash.style.opacity = '0';
                    flash.style.transform = 'translateY(-10px)';
                    setTimeout(() => flash.remove(), 180);
                }, 5000);
            });
        },

        /**
         * Password visibility toggle
         */
        setupPasswordToggles() {
            document.querySelectorAll('.password-toggle').forEach(btn => {
                btn.addEventListener('click', () => {
                    const input = btn.parentElement.querySelector('input');
                    if (input) {
                        const isPassword = input.type === 'password';
                        input.type = isPassword ? 'text' : 'password';
                        btn.classList.toggle('visible', !isPassword);
                    }
                });
            });
        },

        /**
         * Fetch with CSRF
         */
        async fetch(url, options = {}) {
            const csrfToken = document.querySelector('meta[name="_csrf"]')?.content;
            const csrfHeader = document.querySelector('meta[name="_csrf_header"]')?.content;

            const headers = {
                ...options.headers,
            };

            if (csrfToken && csrfHeader) {
                headers[csrfHeader] = csrfToken;
            }

            if (options.method !== 'GET') {
                headers['X-Requested-With'] = 'XMLHttpRequest';
            }

            return window.fetch(url, {
                ...options,
                headers,
                credentials: 'same-origin',
            });
        },

        /**
         * Debounce utility
         */
        debounce(fn, delay) {
            let timeoutId;
            return (...args) => {
                clearTimeout(timeoutId);
                timeoutId = setTimeout(() => fn.apply(this, args), delay);
            };
        },

        /**
         * Throttle utility
         */
        throttle(fn, limit) {
            let inThrottle;
            return (...args) => {
                if (!inThrottle) {
                    fn.apply(this, args);
                    inThrottle = true;
                    setTimeout(() => inThrottle = false, limit);
                }
            };
        },

        /**
         * Format date
         */
        formatDate(date) {
            return new Intl.DateTimeFormat('en-US', {
                year: 'numeric',
                month: 'short',
                day: 'numeric',
            }).format(new Date(date));
        },

        /**
         * Format number with units
         */
        formatNumber(value, decimals = 2) {
            return Number(value).toFixed(decimals);
        },
    };

    // Initialize on DOM ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => Prodesign.init());
    } else {
        Prodesign.init();
    }

    // Expose to global scope
    window.Predesign = Prodesign;
})();

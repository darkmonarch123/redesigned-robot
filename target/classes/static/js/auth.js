/**
 * Prodesign CAD - Auth Pages JavaScript
 */

(function() {
    'use strict';

    document.querySelectorAll('.auth-form').forEach(form => {
        // Add loading state on submit
        form.addEventListener('submit', () => {
            const submitBtn = form.querySelector('button[type="submit"]');
            if (submitBtn) {
                submitBtn.classList.add('loading');
                submitBtn.disabled = true;
            }
        });
    });

    // Password visibility toggle
    document.querySelectorAll('.password-toggle').forEach(btn => {
        btn.addEventListener('click', () => {
            const input = btn.parentElement.querySelector('input');
            if (!input) return;

            const isPassword = input.type === 'password';
            input.type = isPassword ? 'text' : 'password';

            const eyeOpen = btn.querySelector('.icon-eye');
            const eyeClosed = btn.querySelector('.icon-eye-off');

            if (eyeOpen && eyeClosed) {
                eyeOpen.style.display = isPassword ? 'none' : 'block';
                eyeClosed.style.display = isPassword ? 'block' : 'none';
            }
        });
    });

    // Smooth page load animation
    document.querySelectorAll('.auth-panel').forEach(panel => {
        panel.style.opacity = '1';
    });

})();

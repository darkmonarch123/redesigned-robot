/**
 * Prodesign CAD - Signup Validation
 */

(function() {
    'use strict';

    const form = document.getElementById('signupForm');
    if (!form) return;

    const passwordInput = document.getElementById('password');
    const confirmPasswordInput = document.getElementById('confirmPassword');
    const submitBtn = document.getElementById('submitBtn');
    const rulesContainer = document.getElementById('passwordRules');

    const rules = {
        length: { regex: /.{8,}/, element: null },
        upper: { regex: /[A-Z]/, element: null },
        lower: { regex: /[a-z]/, element: null },
        number: { regex: /[0-9]/, element: null },
        special: { regex: /[!@#$%^&*(),.?":{}|<>]/, element: null }
    };

    // Cache rule elements
    Object.keys(rules).forEach(rule => {
        const element = rulesContainer?.querySelector(`[data-rule="${rule}"]`);
        if (element) {
            rules[rule].element = element;
        }
    });

    function validatePassword() {
        const password = passwordInput.value;
        let allPassed = true;

        Object.keys(rules).forEach(rule => {
            const passed = rules[rule].regex.test(password);
            allPassed = allPassed && passed;

            const element = rules[rule].element;
            if (element) {
                element.classList.toggle('valid', passed);
            }
        });

        return allPassed;
    }

    function validatePasswordsMatch() {
        return passwordInput.value === confirmPasswordInput.value &&
               passwordInput.value.length > 0;
    }

    function updateSubmitButton() {
        const passwordValid = validatePassword();
        const passwordsMatch = validatePasswordsMatch();
        submitBtn.disabled = !(passwordValid && passwordsMatch);
    }

    passwordInput?.addEventListener('input', updateSubmitButton);
    confirmPasswordInput?.addEventListener('input', updateSubmitButton);

    // Initial state
    updateSubmitButton();

    // Prevent form submission if invalid
    form.addEventListener('submit', (e) => {
        if (!validatePassword()) {
            e.preventDefault();
            passwordInput.focus();
            return;
        }

        if (!validatePasswordsMatch()) {
            e.preventDefault();

            const errorElement = document.createElement('div');
            errorElement.className = 'flash flash-error';
            errorElement.textContent = 'Passwords do not match';

            const existingError = form.querySelector('.flash-error');
            if (existingError) existingError.remove();

            form.insertBefore(errorElement, form.firstChild);
            return;
        }
    });

})();

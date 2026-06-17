package com.prodesign.cad.dto;

import jakarta.validation.constraints.*;

public sealed interface AuthDTO permits AuthDTO.SignupRequest, AuthDTO.SignupResponse,
                                          AuthDTO.LoginRequest, AuthDTO.PasswordRules {

    record SignupRequest(
        @NotBlank(message = "Email is required")
        @Email(message = "Invalid email format")
        String email,

        @NotBlank(message = "First name is required")
        @Size(min = 1, max = 100, message = "First name must be between 1 and 100 characters")
        String firstName,

        @NotBlank(message = "Last name is required")
        @Size(min = 1, max = 100, message = "Last name must be between 1 and 100 characters")
        String password,

        @NotBlank(message = "Password confirmation is required")
        String confirmPassword
    ) implements AuthDTO {}

    record SignupResponse(
        boolean success,
        String message,
        Long userId
    ) implements AuthDTO {}

    record LoginRequest(
        @NotBlank(message = "Email is required")
        @Email(message = "Invalid email format")
        String email,

        @NotBlank(message = "Password is required")
        String password
    ) implements AuthDTO {}

    record PasswordRules(
        boolean hasLength,
        boolean hasUpper,
        boolean hasLower,
        boolean hasNumber,
        boolean hasSpecial,
        boolean allPassed
    ) implements AuthDTO {

        public static PasswordRules validate(String password) {
            boolean hasLength = password != null && password.length() >= 8;
            boolean hasUpper = password != null && password.matches(".*[A-Z].*");
            boolean hasLower = password != null && password.matches(".*[a-z].*");
            boolean hasNumber = password != null && password.matches(".*[0-9].*");
            boolean hasSpecial = password != null && password.matches(".*[!@#$%^&*(),.?\":{}|<>].*");

            return new PasswordRules(
                hasLength, hasUpper, hasLower, hasNumber, hasSpecial,
                hasLength && hasUpper && hasLower && hasNumber && hasSpecial
            );
        }
    }
}

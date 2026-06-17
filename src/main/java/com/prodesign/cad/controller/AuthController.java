package com.prodesign.cad.controller;

import com.prodesign.cad.dto.AuthDTO;
import com.prodesign.cad.service.ServiceException;
import com.prodesign.cad.service.UserService;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.validation.BindingResult;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.support.RedirectAttributes;

@Controller
@RequiredArgsConstructor
@Slf4j
public class AuthController {

    private final UserService userService;

    @GetMapping("/")
    public String root() {
        return "redirect:/login";
    }

    @GetMapping("/login")
    public String loginPage(
        @RequestParam(value = "error", required = false) String error,
        @RequestParam(value = "logout", required = false) String logout,
        @RequestParam(value = "registered", required = false) String registered,
        Model model
    ) {
        if (error != null) {
            model.addAttribute("loginError", "Invalid email or password");
        }
        if (logout != null) {
            model.addAttribute("logoutSuccess", "You have been signed out successfully");
        }
        if (registered != null) {
            model.addAttribute("registeredSuccess", "Account created successfully. Please sign in.");
        }

        return "auth/login";
    }

    @GetMapping("/signup")
    public String signupPage(Model model) {
        return "auth/signup";
    }

    @PostMapping("/signup")
    public String signupSubmit(
        @RequestParam String email,
        @RequestParam String firstName,
        @RequestParam String lastName,
        @RequestParam String password,
        @RequestParam String confirmPassword,
        HttpServletRequest request,
        RedirectAttributes redirectAttributes
    ) {
        try {
            AuthDTO.SignupRequest signupRequest = new AuthDTO.SignupRequest(
                email, firstName, lastName, password, confirmPassword
            );

            userService.createUser(signupRequest);

            redirectAttributes.addFlashAttribute("registeredSuccess", "Account created successfully. Please sign in.");
            return "redirect:/login?registered=true";

        } catch (ServiceException e) {
            log.warn("Signup failed: {}", e.getMessage());
            redirectAttributes.addFlashAttribute("signupError", e.getMessage());
            redirectAttributes.addFlashAttribute("signupEmail", email);
            redirectAttributes.addFlashAttribute("signupFirstName", firstName);
            redirectAttributes.addFlashAttribute("signupLastName", lastName);
            return "redirect:/signup";
        } catch (Exception e) {
            log.error("Unexpected error during signup", e);
            redirectAttributes.addFlashAttribute("signupError", "An unexpected error occurred. Please try again.");
            return "redirect:/signup";
        }
    }
}

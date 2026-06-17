package com.prodesign.cad.controller;

import com.prodesign.cad.domain.Project;
import com.prodesign.cad.domain.User;
import com.prodesign.cad.dto.ProjectDTO;
import com.prodesign.cad.service.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.support.RedirectAttributes;

import java.util.List;
import java.util.Map;

@Controller
@RequiredArgsConstructor
@Slf4j
public class DashboardController {

    private final ProjectService projectService;
    private final UserService userService;

    @GetMapping("/dashboard")
    public String index(
        @AuthenticationPrincipal UserDetails userDetails,
        Model model
    ) {
        User user = userService.findByEmail(userDetails.getUsername())
            .orElseThrow(() -> new IllegalStateException("User not found"));

        List<Project> projects = projectService.findByOwnerId(user.getId());

        List<ProjectDTO.ProjectSummary> projectSummaries = projects.stream()
            .map(ProjectDTO.ProjectSummary::from)
            .toList();

        model.addAttribute("user", user);
        model.addAttribute("projects", projectSummaries);
        model.addAttribute("projectCount", projectSummaries.size());

        return "dashboard/index";
    }

    @PostMapping("/dashboard/project")
    public String createProject(
        @RequestParam String name,
        @RequestParam(required = false) String description,
        @RequestParam(required = false, defaultValue = "MILLIMETERS") String units,
        @AuthenticationPrincipal UserDetails userDetails,
        RedirectAttributes redirectAttributes
    ) {
        try {
            User user = userService.findByEmail(userDetails.getUsername())
                .orElseThrow(() -> new IllegalStateException("User not found"));

            ProjectDTO.CreateRequest request = new ProjectDTO.CreateRequest(name, description, units);
            Project project = projectService.createProject(user.getId(), request);

            log.info("Created project {} for user {}", project.getId(), user.getId());

            return "redirect:/editor/" + project.getId();

        } catch (ServiceException e) {
            log.warn("Project creation failed: {}", e.getMessage());
            redirectAttributes.addFlashAttribute("createError", e.getMessage());
            return "redirect:/dashboard";
        } catch (Exception e) {
            log.error("Unexpected error during project creation", e);
            redirectAttributes.addFlashAttribute("createError", "Failed to create project");
            return "redirect:/dashboard";
        }
    }

    @DeleteMapping("/api/project/{id}")
    @ResponseBody
    public ResponseEntity<?> deleteProject(
        @PathVariable Long id,
        @AuthenticationPrincipal UserDetails userDetails
    ) {
        try {
            User user = userService.findByEmail(userDetails.getUsername())
                .orElseThrow(() -> new IllegalStateException("User not found"));

            projectService.deleteProject(id, user.getId());
            return ResponseEntity.ok(Map.of("success", true, "message", "Project deleted"));

        } catch (ServiceException e) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", e.getMessage()));
        }
    }

    @GetMapping("/api/user/stats")
    @ResponseBody
    public ResponseEntity<?> getUserStats(@AuthenticationPrincipal UserDetails userDetails) {
        User user = userService.findByEmail(userDetails.getUsername())
            .orElseThrow(() -> new IllegalStateException("User not found"));

        long projectCount = projectService.countByOwner(user.getId());

        return ResponseEntity.ok(Map.of(
            "projectCount", projectCount,
            "userId", user.getId(),
            "email", user.getEmail(),
            "fullName", user.getFullName()
        ));
    }
}

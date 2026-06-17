package com.prodesign.cad.controller;

import com.prodesign.cad.domain.*;
import com.prodesign.cad.dto.EditorDTO;
import com.prodesign.cad.dto.ProjectDTO;
import com.prodesign.cad.service.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@Controller
@RequestMapping("/editor")
@RequiredArgsConstructor
@Slf4j
public class EditorController {

    private final ProjectService projectService;
    private final SnapshotService snapshotService;
    private final LayerService layerService;
    private final UserService userService;

    @GetMapping("/{id}")
    public String open(
        @PathVariable Long id,
        @AuthenticationPrincipal UserDetails userDetails,
        Model model
    ) {
        User user = userService.findByEmail(userDetails.getUsername())
            .orElseThrow(() -> new IllegalStateException("User not found"));

        Project project = projectService.findByIdAndOwnerWithLayers(id, user.getId())
            .orElseThrow(() -> new IllegalStateException("Project not found"));

        Optional<Snapshot> latestSnapshot = snapshotService.findLatestByProjectId(id);

        List<Snapshot> snapshots = snapshotService.findByProjectId(id);
        List<EditorDTO.SnapshotResponse> snapshotResponses = snapshots.stream()
            .limit(50)
            .map(EditorDTO.SnapshotResponse::from)
            .toList();

        model.addAttribute("user", user);
        model.addAttribute("project", ProjectDTO.ProjectResponse.from(project));
        model.addAttribute("layers", project.getLayers().stream()
            .map(ProjectDTO.LayerInfo::from)
            .toList());
        model.addAttribute("snapshots", snapshotResponses);
        model.addAttribute("latestSnapshot", latestSnapshot.map(EditorDTO.SnapshotResponse::from).orElse(null));

        return "editor/index";
    }

    @PostMapping("/{id}/save")
    @ResponseBody
    public ResponseEntity<?> saveSnapshot(
        @PathVariable Long id,
        @RequestBody EditorDTO.SaveSnapshotRequest request,
        @AuthenticationPrincipal UserDetails userDetails
    ) {
        try {
            User user = userService.findByEmail(userDetails.getUsername())
                .orElseThrow(() -> new IllegalStateException("User not found"));

            Snapshot snapshot = snapshotService.createSnapshot(id, user.getId(), request);

            log.info("Saved snapshot {} for project {}", snapshot.getId(), id);

            return ResponseEntity.ok(EditorDTO.SnapshotResponse.from(snapshot));

        } catch (ServiceException e) {
            return ResponseEntity.badRequest()
                .body(Map.of("success", false, "message", e.getMessage()));
        }
    }

    @PostMapping("/{id}/autosave")
    @ResponseBody
    public ResponseEntity<?> autoSave(
        @PathVariable Long id,
        @RequestBody EditorDTO.SaveSnapshotRequest request,
        @AuthenticationPrincipal UserDetails userDetails
    ) {
        try {
            User user = userService.findByEmail(userDetails.getUsername())
                .orElseThrow(() -> new IllegalStateException("User not found"));

            EditorDTO.SaveSnapshotRequest autoSaveRequest = new EditorDTO.SaveSnapshotRequest(
                "Auto-save", null, request.entityData(),
                request.layerData(), request.viewportData(), true
            );

            Snapshot snapshot = snapshotService.createSnapshot(id, user.getId(), autoSaveRequest);
            return ResponseEntity.ok(EditorDTO.SnapshotResponse.from(snapshot));

        } catch (Exception e) {
            log.error("Auto-save failed for project {}", id, e);
            return ResponseEntity.ok(Map.of("autoSaved", false, "reason", e.getMessage()));
        }
    }

    @GetMapping("/{projectId}/snapshot/{snapshotId}")
    @ResponseBody
    public ResponseEntity<?> loadSnapshot(
        @PathVariable Long projectId,
        @PathVariable Long snapshotId,
        @AuthenticationPrincipal UserDetails userDetails
    ) {
        User user = userService.findByEmail(userDetails.getUsername())
            .orElseThrow(() -> new IllegalStateException("User not found"));

        projectService.findByIdAndOwner(projectId, user.getId())
            .orElseThrow(() -> new IllegalStateException("Project not found"));

        Snapshot snapshot = snapshotService.findByIdAndProject(snapshotId, projectId)
            .orElseThrow(() -> new IllegalStateException("Snapshot not found"));

        Map<String, Object> data = new LinkedHashMap<>();
        data.put("id", snapshot.getId());
        data.put("name", snapshot.getName());
        data.put("description", snapshot.getDescription());
        data.put("entityData", snapshot.getEntityData());
        data.put("layerData", snapshot.getLayerData());
        data.put("viewportData", snapshot.getViewportData());
        data.put("createdAt", snapshot.getCreatedAt().toString());

        return ResponseEntity.ok(data);
    }

    @DeleteMapping("/{projectId}/snapshot/{snapshotId}")
    @ResponseBody
    public ResponseEntity<?> deleteSnapshot(
        @PathVariable Long projectId,
        @PathVariable Long snapshotId,
        @AuthenticationPrincipal UserDetails userDetails
    ) {
        try {
            User user = userService.findByEmail(userDetails.getUsername())
                .orElseThrow(() -> new IllegalStateException("User not found"));

            projectService.findByIdAndOwner(projectId, user.getId())
                .orElseThrow(() -> new IllegalStateException("Project not found"));

            snapshotService.deleteSnapshot(snapshotId, projectId);

            return ResponseEntity.ok(Map.of("success", true));

        } catch (Exception e) {
            return ResponseEntity.badRequest()
                .body(Map.of("success", false, "message", e.getMessage()));
        }
    }

    @GetMapping("/{id}/export/pdf")
    public ResponseEntity<byte[]> exportPdf(
        @PathVariable Long id,
        @RequestParam(required = false) String format,
        @AuthenticationPrincipal UserDetails userDetails
    ) {
        // PDF export handled via frontend PDF service
        // This endpoint provides server-side PDF generation metadata
        return ResponseEntity.status(HttpStatus.NOT_IMPLEMENTED)
            .build();
    }
}

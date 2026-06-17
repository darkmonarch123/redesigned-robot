package com.prodesign.cad.dto;

import jakarta.validation.constraints.*;
import com.prodesign.cad.domain.Snapshot;

import java.time.Instant;

public sealed interface EditorDTO permits EditorDTO.SaveSnapshotRequest, EditorDTO.SnapshotResponse,
                                          EditorDTO.ViewportState, EditorDTO.EditorState {

    record SaveSnapshotRequest(
        @NotBlank(message = "Snapshot name is required")
        @Size(max = 200, message = "Snapshot name must be at most 200 characters")
        String name,

        @Size(max = 1000, message = "Description must be at most 1000 characters")
        String description,

        @NotBlank(message = "Entity data is required")
        String entityData,

        String layerData,

        String viewportData,

        boolean autoSave
    ) implements EditorDTO {}

    record SnapshotResponse(
        Long id,
        String name,
        String description,
        boolean autoSave,
        Instant createdAt
    ) implements EditorDTO {
        public static SnapshotResponse from(Snapshot snapshot) {
            return new SnapshotResponse(
                snapshot.getId(),
                snapshot.getName(),
                snapshot.getDescription(),
                snapshot.isAutoSave(),
                snapshot.getCreatedAt()
            );
        }
    }

    record ViewportState(
        double zoom,
        double panX,
        double panY,
        double width,
        double height
    ) implements EditorDTO {}

    record EditorState(
        ViewportState viewport,
        String entities,
        String layers,
        String selectedEntityIds,
        long activeLayerId,
        String activeTool
    ) implements EditorDTO {}
}

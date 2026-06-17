package com.prodesign.cad.dto;

import jakarta.validation.constraints.*;
import com.prodesign.cad.domain.Project;
import com.prodesign.cad.domain.Layer;

import java.time.Instant;
import java.util.List;

public sealed interface ProjectDTO permits ProjectDTO.CreateRequest, ProjectDTO.UpdateRequest,
                                           ProjectDTO.ProjectResponse, ProjectDTO.ProjectSummary,
                                           ProjectDTO.LayerInfo {

    record CreateRequest(
        @NotBlank(message = "Project name is required")
        @Size(max = 200, message = "Project name must be at most 200 characters")
        String name,

        @Size(max = 1000, message = "Description must be at most 1000 characters")
        String description,

        String units
    ) implements ProjectDTO {}

    record UpdateRequest(
        @NotBlank(message = "Project name is required")
        @Size(max = 200, message = "Project name must be at most 200 characters")
        String name,

        @Size(max = 1000, message = "Description must be at most 1000 characters")
        String description,

        String status,
        String units,
        Double scaleNumerator,
        Double scaleDenominator,
        Double gridSpacing,
        Boolean gridVisible,
        Boolean snapEnabled,
        String backgroundColor
    ) implements ProjectDTO {}

    record ProjectResponse(
        Long id,
        String name,
        String description,
        String status,
        String units,
        double scaleNumerator,
        double scaleDenominator,
        String scaleRatio,
        double viewportWidth,
        double viewportHeight,
        double gridSpacing,
        boolean gridVisible,
        boolean snapEnabled,
        String backgroundColor,
        Instant createdAt,
        Instant updatedAt,
        List<LayerInfo> layers,
        int snapshotCount
    ) implements ProjectDTO {
        public static ProjectResponse from(Project project) {
            List<LayerInfo> layers = project.getLayers().stream()
                .map(LayerInfo::from)
                .toList();

            return new ProjectResponse(
                project.getId(),
                project.getName(),
                project.getDescription(),
                project.getStatus().name(),
                project.getUnits().name(),
                project.getScaleNumerator(),
                project.getScaleDenominator(),
                project.getScaleRatio(),
                project.getViewportWidth(),
                project.getViewportHeight(),
                project.getGridSpacing(),
                project.isGridVisible(),
                project.isSnapEnabled(),
                project.getBackgroundColor(),
                project.getCreatedAt(),
                project.getUpdatedAt(),
                layers,
                project.getSnapshots().size()
            );
        }
    }

    record ProjectSummary(
        Long id,
        String name,
        String description,
        String status,
        String scaleRatio,
        int layerCount,
        int snapshotCount,
        Instant createdAt,
        Instant updatedAt
    ) implements ProjectDTO {
        public static ProjectSummary from(Project project) {
            return new ProjectSummary(
                project.getId(),
                project.getName(),
                project.getDescription(),
                project.getStatus().name(),
                project.getScaleRatio(),
                project.getLayers().size(),
                project.getSnapshots().size(),
                project.getCreatedAt(),
                project.getUpdatedAt()
            );
        }
    }

    record LayerInfo(
        Long id,
        String name,
        int ordering,
        boolean visible,
        boolean locked,
        String lineColor,
        String fillColor,
        double lineWeight,
        double transparency,
        String lineStyle
    ) implements ProjectDTO {
        public static LayerInfo from(Layer layer) {
            return new LayerInfo(
                layer.getId(),
                layer.getName(),
                layer.getOrdering(),
                layer.isVisible(),
                layer.isLocked(),
                layer.getLineColor(),
                layer.getFillColor(),
                layer.getLineWeight(),
                layer.getTransparency(),
                layer.getLineStyle()
            );
        }
    }
}

package com.prodesign.cad.service;

import com.prodesign.cad.domain.*;
import com.prodesign.cad.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
@Slf4j
public class LayerService {

    private final LayerRepository layerRepository;
    private final ProjectRepository projectRepository;

    @Transactional
    public Layer createLayer(Long projectId, Long userId, String name) {
        Project project = projectRepository.findByIdAndOwnerId(projectId, userId)
            .orElseThrow(() -> new ServiceException("Project not found", "PROJECT_NOT_FOUND"));

        long existingCount = layerRepository.countByProjectId(projectId);
        int order = (int) existingCount;

        Layer layer = Layer.builder()
            .name(name != null ? name.trim() : "Layer " + (order + 1))
            .project(project)
            .ordering(order)
            .visible(true)
            .locked(false)
            .lineColor("#047857")
            .fillColor("#FFFFFF")
            .lineWeight(0.5)
            .transparency(0.0)
            .lineStyle("solid")
            .build();

        return layerRepository.save(layer);
    }

    @Transactional(readOnly = true)
    public List<Layer> findByProjectId(Long projectId) {
        return layerRepository.findByProjectIdOrderByOrderingAsc(projectId);
    }

    @Transactional
    public Layer updateLayer(Long layerId, Long projectId, LayerUpdateRequest request) {
        Layer layer = layerRepository.findByIdAndProjectId(layerId, projectId)
            .orElseThrow(() -> new ServiceException("Layer not found", "LAYER_NOT_FOUND"));

        if (request.name() != null) {
            layer.setName(request.name().trim());
        }
        if (request.ordering() >= 0) {
            layer.setOrdering(request.ordering());
        }
        if (request.visible() != null) {
            layer.setVisible(request.visible());
        }
        if (request.locked() != null) {
            layer.setLocked(request.locked());
        }
        if (request.lineColor() != null) {
            layer.setLineColor(request.lineColor());
        }
        if (request.fillColor() != null) {
            layer.setFillColor(request.fillColor());
        }
        if (request.lineWeight() >= 0) {
            layer.setLineWeight(request.lineWeight());
        }
        if (request.transparency() >= 0) {
            layer.setTransparency(request.transparency());
        }
        if (request.lineStyle() != null) {
            layer.setLineStyle(request.lineStyle());
        }

        return layer;
    }

    @Transactional
    public void deleteLayer(Long layerId, Long projectId) {
        if (!layerRepository.existsByIdAndProjectId(layerId, projectId)) {
            throw new ServiceException("Layer not found", "LAYER_NOT_FOUND");
        }
        layerRepository.deleteById(layerId);
    }

    @Transactional
    public void reorderLayers(Long projectId, List<Long> layerIds) {
        List<Layer> layers = layerRepository.findByProjectIdOrderByOrderingAsc(projectId);

        for (int i = 0; i < layerIds.size(); i++) {
            Long layerId = layerIds.get(i);
            Layer layer = layers.stream()
                .filter(l -> l.getId().equals(layerId))
                .findFirst()
                .orElseThrow(() -> new ServiceException("Layer not found: " + layerId, "LAYER_NOT_FOUND"));
            layer.setOrdering(i);
        }
    }

    public record LayerUpdateRequest(
        String name,
        int ordering,
        Boolean visible,
        Boolean locked,
        String lineColor,
        String fillColor,
        double lineWeight,
        double transparency,
        String lineStyle
    ) {}
}

package com.prodesign.cad.service;

import com.prodesign.cad.domain.*;
import com.prodesign.cad.dto.ProjectDTO;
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
public class ProjectService {

    private final ProjectRepository projectRepository;
    private final LayerRepository layerRepository;
    private final SnapshotRepository snapshotRepository;
    private final UserRepository userRepository;

    @Transactional
    public Project createProject(Long userId, ProjectDTO.CreateRequest request) {
        User owner = userRepository.findById(userId)
            .orElseThrow(() -> new ServiceException("User not found", "USER_NOT_FOUND"));

        Project.Units units = Project.Units.MILLIMETERS;
        if (request.units() != null) {
            try {
                units = Project.Units.valueOf(request.units().toUpperCase());
            } catch (IllegalArgumentException e) {
                log.warn("Invalid units value: {}, defaulting to MILLIMETERS", request.units());
            }
        }

        Project project = Project.builder()
            .name(request.name().trim())
            .description(request.description() != null ? request.description().trim() : null)
            .owner(owner)
            .status(Project.ProjectStatus.DRAFT)
            .units(units)
            .build();

        project = projectRepository.save(project);

        Layer defaultLayer = Layer.createDefault(project, 0);
        layerRepository.save(defaultLayer);

        Snapshot initialSnapshot = Snapshot.createDefault(project);
        initialSnapshot.setName("Initial State");
        snapshotRepository.save(initialSnapshot);

        project.getLayers().add(defaultLayer);
        project.getSnapshots().add(initialSnapshot);

        return project;
    }

    @Transactional(readOnly = true)
    public List<Project> findByOwnerId(Long userId) {
        return projectRepository.findByOwnerIdOrderByCreatedAtDesc(userId);
    }

    @Transactional(readOnly = true)
    public Optional<Project> findByIdAndOwner(Long projectId, Long userId) {
        return projectRepository.findByIdAndOwnerId(projectId, userId);
    }

    @Transactional(readOnly = true)
    public Optional<Project> findByIdAndOwnerWithLayers(Long projectId, Long userId) {
        return projectRepository.findByIdAndOwnerIdWithLayers(projectId, userId);
    }

    @Transactional
    public Project updateProject(Long projectId, Long userId, ProjectDTO.UpdateRequest request) {
        Project project = projectRepository.findByIdAndOwnerId(projectId, userId)
            .orElseThrow(() -> new ServiceException("Project not found", "PROJECT_NOT_FOUND"));

        if (request.name() != null) {
            project.setName(request.name().trim());
        }
        if (request.description() != null) {
            project.setDescription(request.description().trim());
        }
        if (request.status() != null) {
            try {
                project.setStatus(Project.ProjectStatus.valueOf(request.status().toUpperCase()));
            } catch (IllegalArgumentException e) {
                log.warn("Invalid status value: {}", request.status());
            }
        }
        if (request.units() != null) {
            try {
                project.setUnits(Project.Units.valueOf(request.units().toUpperCase()));
            } catch (IllegalArgumentException e) {
                log.warn("Invalid units value: {}", request.units());
            }
        }
        if (request.scaleNumerator() != null) {
            project.setScaleNumerator(request.scaleNumerator());
        }
        if (request.scaleDenominator() != null) {
            project.setScaleDenominator(request.scaleDenominator());
        }
        if (request.gridSpacing() != null) {
            project.setGridSpacing(request.gridSpacing());
        }
        if (request.gridVisible() != null) {
            project.setGridVisible(request.gridVisible());
        }
        if (request.snapEnabled() != null) {
            project.setSnapEnabled(request.snapEnabled());
        }
        if (request.backgroundColor() != null) {
            project.setBackgroundColor(request.backgroundColor());
        }

        return project;
    }

    @Transactional
    public void deleteProject(Long projectId, Long userId) {
        if (!projectRepository.existsByIdAndOwnerId(projectId, userId)) {
            throw new ServiceException("Project not found", "PROJECT_NOT_FOUND");
        }
        projectRepository.deleteById(projectId);
    }

    @Transactional(readOnly = true)
    public long countByOwner(Long userId) {
        return projectRepository.countByOwnerId(userId);
    }
}

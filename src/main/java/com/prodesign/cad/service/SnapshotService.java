package com.prodesign.cad.service;

import com.prodesign.cad.domain.*;
import com.prodesign.cad.dto.EditorDTO;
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
public class SnapshotService {

    private final SnapshotRepository snapshotRepository;
    private final ProjectRepository projectRepository;

    @Transactional
    public Snapshot createSnapshot(Long projectId, Long userId, EditorDTO.SaveSnapshotRequest request) {
        Project project = projectRepository.findByIdAndOwnerId(projectId, userId)
            .orElseThrow(() -> new ServiceException("Project not found", "PROJECT_NOT_FOUND"));

        Snapshot snapshot = Snapshot.builder()
            .name(request.name().trim())
            .description(request.description() != null ? request.description().trim() : null)
            .project(project)
            .entityData(request.entityData())
            .layerData(request.layerData())
            .viewportData(request.viewportData())
            .autoSave(request.autoSave())
            .build();

        return snapshotRepository.save(snapshot);
    }

    @Transactional(readOnly = true)
    public List<Snapshot> findByProjectId(Long projectId) {
        return snapshotRepository.findByProjectIdOrderByCreatedAtDesc(projectId);
    }

    @Transactional(readOnly = true)
    public Optional<Snapshot> findByIdAndProject(Long snapshotId, Long projectId) {
        return snapshotRepository.findByIdAndProjectId(snapshotId, projectId);
    }

    @Transactional(readOnly = true)
    public Optional<Snapshot> findLatestByProjectId(Long projectId) {
        return snapshotRepository.findFirstByProjectIdOrderByCreatedAtDesc(projectId);
    }

    @Transactional(readOnly = true)
    public Optional<Snapshot> findLatestAutoSave(Long projectId) {
        return snapshotRepository.findLatestAutoSaveByProjectId(projectId);
    }

    @Transactional
    public void deleteSnapshot(Long snapshotId, Long projectId) {
        if (!snapshotRepository.existsByIdAndProjectId(snapshotId, projectId)) {
            throw new ServiceException("Snapshot not found", "SNAPSHOT_NOT_FOUND");
        }
        snapshotRepository.deleteById(snapshotId);
    }
}
